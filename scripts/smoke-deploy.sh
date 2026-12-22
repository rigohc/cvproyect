#!/usr/bin/env bash
set -euo pipefail

base_url=${1:?Indica la URL del portafolio}

curl -fsS --max-time 15 "$base_url/api/health" | grep -Fq '"status":"ok"'
curl -fsS --max-time 15 "$base_url/" >/dev/null
curl -fsS --max-time 15 "$base_url/demos/" >/dev/null

answer=$(curl -fsS --max-time 15 "$base_url/api/assistant" \
  -H 'Content-Type: application/json' \
  --data '{"message":"cuanto tiempo llevas manejando php y laravel"}')
[[ $answer == *'PHP'* && $answer == *'Laravel'* ]]

validation_status=$(curl -sS --max-time 15 -o /dev/null -w '%{http_code}' \
  "$base_url/api/contact" -H 'Content-Type: application/json' --data '{}')
[[ $validation_status == 429 ]]

printf 'Sitio, demo, asistente y validación inicial del formulario verificados.\n'
