export type PaymentScenarioId = "approved" | "rejected" | "timeout";
export type EventTone = "neutral" | "success" | "error" | "warning";

export interface PaymentEventTemplate {
  source: string;
  name: string;
  detail: string;
  tone: EventTone;
  delay: number;
}

export interface PaymentScenario {
  id: PaymentScenarioId;
  label: string;
  description: string;
  finalState: "success" | "error";
  finalMessage: string;
  events: PaymentEventTemplate[];
}

export const paymentScenarios: Record<PaymentScenarioId, PaymentScenario> = {
  approved: {
    id: "approved",
    label: "Pago aprobado",
    description: "Autorización completa y publicación de eventos de dominio.",
    finalState: "success",
    finalMessage: "Pago aprobado. La orden quedó confirmada y auditable.",
    events: [
      { source: "API Gateway", name: "payment.requested", detail: "JWT válido, contrato REST v1 aceptado.", tone: "neutral", delay: 240 },
      { source: "Payments", name: "idempotency.reserved", detail: "La llave quedó reservada para esta operación.", tone: "neutral", delay: 300 },
      { source: "Orders", name: "inventory.reserved", detail: "La SAGA registró la reserva antes del cobro.", tone: "neutral", delay: 340 },
      { source: "Provider ACL", name: "payment.authorized", detail: "El adaptador normalizó la respuesta del proveedor.", tone: "success", delay: 430 },
      { source: "Event Bus", name: "payment.approved", detail: "Finanzas y notificaciones pueden consumir el evento.", tone: "success", delay: 320 },
      { source: "Orders", name: "order.confirmed", detail: "La SAGA cerró sin acciones compensatorias.", tone: "success", delay: 260 },
    ],
  },
  rejected: {
    id: "rejected",
    label: "Rechazo y compensación",
    description: "El proveedor rechaza el pago y la SAGA libera la reserva.",
    finalState: "error",
    finalMessage: "Pago rechazado. La reserva se liberó mediante una compensación.",
    events: [
      { source: "API Gateway", name: "payment.requested", detail: "JWT válido, contrato REST v1 aceptado.", tone: "neutral", delay: 240 },
      { source: "Payments", name: "idempotency.reserved", detail: "La operación puede reintentarse sin duplicar cargos.", tone: "neutral", delay: 300 },
      { source: "Orders", name: "inventory.reserved", detail: "La SAGA abrió una transacción distribuida.", tone: "neutral", delay: 340 },
      { source: "Provider ACL", name: "payment.rejected", detail: "El proveedor devolvió fondos insuficientes.", tone: "error", delay: 430 },
      { source: "Orders", name: "inventory.released", detail: "Se ejecutó la acción compensatoria definida.", tone: "warning", delay: 360 },
      { source: "Event Bus", name: "saga.compensated", detail: "El resultado quedó disponible para auditoría.", tone: "warning", delay: 260 },
    ],
  },
  timeout: {
    id: "timeout",
    label: "Timeout y reintento",
    description: "Un timeout activa reintento; la idempotencia evita duplicados.",
    finalState: "success",
    finalMessage: "Pago aprobado tras el reintento. No se generaron cargos duplicados.",
    events: [
      { source: "API Gateway", name: "payment.requested", detail: "JWT válido, contrato REST v1 aceptado.", tone: "neutral", delay: 240 },
      { source: "Payments", name: "idempotency.reserved", detail: "La llave quedó ligada al intento original.", tone: "neutral", delay: 300 },
      { source: "Provider ACL", name: "provider.timeout", detail: "El proveedor no respondió dentro del límite.", tone: "error", delay: 460 },
      { source: "Retry Policy", name: "retry.scheduled", detail: "Backoff controlado; se conserva la misma llave.", tone: "warning", delay: 380 },
      { source: "Payments", name: "idempotency.hit", detail: "El segundo intento reutiliza la operación existente.", tone: "neutral", delay: 300 },
      { source: "Provider ACL", name: "payment.authorized", detail: "La respuesta tardía fue reconciliada una sola vez.", tone: "success", delay: 430 },
      { source: "Event Bus", name: "payment.approved", detail: "La orden continúa sin duplicar efectos secundarios.", tone: "success", delay: 280 },
    ],
  },
};

export const architectureLayers = [
  { layer: "Cliente", technology: "React 19", contract: "HTTPS + REST", responsibility: "Captura, validación y seguimiento del pago." },
  { layer: "Entrada", technology: "API Gateway", contract: "OpenAPI · OAuth2/JWT", responsibility: "Autenticación, routing, throttling y versionado." },
  { layer: "Aplicación", technology: ".NET 8", contract: "REST externo · gRPC interno", responsibility: "Casos de uso, idempotencia y orquestación SAGA." },
  { layer: "Dominio", technology: "Arquitectura hexagonal", contract: "Puertos + eventos", responsibility: "Reglas de pagos aisladas de proveedores e infraestructura." },
  { layer: "Mensajería", technology: "RabbitMQ", contract: "Eventos versionados", responsibility: "Entrega al menos una vez, reintentos y consumidores desacoplados." },
  { layer: "Persistencia", technology: "MySQL 8 / Supabase", contract: "Outbox + auditoría", responsibility: "Transacciones, estados, trazabilidad y lectura en tiempo real." },
  { layer: "Integración", technology: "Anti-Corruption Layer", contract: "Adaptador de proveedor", responsibility: "Traduce respuestas externas sin contaminar el dominio." },
];

export const evolutionSteps = [
  { title: "Simulador local", detail: "La versión publicada hoy demuestra estados, idempotencia, SAGA y eventos sin manejar dinero real." },
  { title: "Persistencia con Supabase", detail: "Agregar Auth, PostgreSQL y Realtime para consultar transacciones de prueba y su bitácora." },
  { title: "Servicios reales de laboratorio", detail: "Separar API Gateway, Payments y Notifications con .NET 8, MySQL 8 y RabbitMQ en Docker." },
  { title: "Entrega en AWS", detail: "Desplegar contenedores, RDS y observabilidad; automatizar pruebas y releases mediante CI/CD." },
];
