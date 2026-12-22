# Desplegar el portafolio

El portafolio usa Astro con renderizado en servidor. La página principal, la demo y las rutas `/api/assistant` y `/api/contact` pueden ejecutarse con el adaptador de Vercel o con el servidor Node incluido en la imagen Docker.

## Qué se adaptó desde Magento

| En Magento | En este portafolio |
| --- | --- |
| Dockerfile por etapas | Instalar con `npm ci`, compilar Astro y arrancar una imagen preparada. |
| Caché BuildKit y registro | GitHub Actions reutiliza capas y publica en GHCR una imagen para x64 y ARM64 identificada por commit. |
| Comprobaciones del rollout y configuración del entorno | Compose espera a que el servidor responda. El script comprueba también el sitio, la demo y las APIs, y restaura la imagen anterior si falla. Las claves privadas se inyectan al arrancar. |

La VM descarga la imagen por digest y reemplaza el contenedor. El cambio de contenedor en una sola VM puede causar una interrupción breve. El tiempo depende de cuánto tarde en descargar la imagen y arrancar.

## Publicación con GitHub

El workflow [Verificar y publicar contenedor](../.github/workflows/container.yml) prueba el contenedor en pull requests y publica la imagen en los envíos a `main`. Usa **Run workflow** en `main` para volver a generar la imagen si cambiaste las variables públicas. Obtén el comando exacto de despliegue en el resumen de la ejecución. GitHub Container Registry crea los paquetes como privados inicialmente. Para descargar la imagen desde el VPS, usa una sesión autenticada con permiso `read:packages` o cambia a público el paquete si quieres distribuir la imagen.

La integración Git de Vercel puede seguir publicando desde `main`. Su compilación usa `npm run build`.

## Primer despliegue en Oracle Cloud o Contabo

1. Prepara una VM Linux con Docker, Compose v2, Git, curl y `flock` (util-linux). En una VM ARM de Oracle selecciona una distribución ARM64. Para HTTPS configura el DNS hacia la IP pública y habilita 80 y 443 en la red de la VM y el firewall del sistema. Limita SSH a las direcciones de administración.
2. Clona el repositorio y prepara un archivo local para las variables del servidor.

   ```bash
   git clone https://github.com/rigohc/cvproyect.git
   cd cvproyect
   install -m 600 .env.example .env.deploy
   ```

3. Configura las variables de compilación en **Settings → Secrets and variables → Actions → Variables** de GitHub antes de generar la imagen. Pon el dominio exacto, por ejemplo `cv.example.com`, en `CV_PUBLIC_HOSTNAME` para que Astro reconozca el HTTPS del proxy. Para enviar el formulario configura `PUBLIC_WEB3FORMS_ACCESS_KEY`. Si usas Turnstile, configura `PUBLIC_TURNSTILE_SITE_KEY` en GitHub y `TURNSTILE_SECRET_KEY` en `.env.deploy`. `OPENAI_API_KEY` es opcional y se lee de `.env.deploy`. En Vercel, configura las variables de contacto y del asistente en el proyecto.
4. Ejecuta el comando del resumen de GitHub Actions en el VPS. Para las siguientes versiones, actualiza el checkout con `git pull --ff-only` y ejecuta el comando del nuevo digest.

   ```bash
   bash scripts/deploy-vps.sh ghcr.io/rigohc/cvproyect@sha256:<digest>
   ```

5. Configura el proxy HTTPS en la VM. Compose publica la app en `127.0.0.1:4321`. Por ejemplo, con Caddy en el host:

   ```caddyfile
   cv.example.com {
     reverse_proxy 127.0.0.1:4321
   }
   ```

6. Verifica también la URL pública.

   ```bash
   bash scripts/smoke-deploy.sh https://cv.example.com
   ```

Para volver a un release concreto, repite el comando con el digest anterior. Conserva el acceso a esas imágenes en el registro.
