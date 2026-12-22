#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

image=${1:-}
if [[ ! $image =~ ^ghcr\.io/rigohc/cvproyect@sha256:[0-9a-f]{64}$ ]]; then
  printf 'Uso: bash scripts/deploy-vps.sh ghcr.io/rigohc/cvproyect@sha256:<digest>\n' >&2
  exit 2
fi

exec 9>.deploy.lock
flock -n 9

export CV_IMAGE=$image
compose=(docker compose --env-file .env.deploy)
old_container=$("${compose[@]}" ps -q app)
old_image=
if [[ -n $old_container ]]; then
  old_image=$(docker inspect --format '{{.Config.Image}}' "$old_container")
fi

"${compose[@]}" pull app
if "${compose[@]}" up -d --wait --wait-timeout 90 --pull never &&
  address=$("${compose[@]}" port app 4321) &&
  bash scripts/smoke-deploy.sh "http://$address"; then
  printf 'Versión activa: %s\n' "$CV_IMAGE"
  exit 0
fi

if [[ -n $old_image && $old_image != "$CV_IMAGE" ]]; then
  printf 'Falló la comprobación. Restaurando %s\n' "$old_image" >&2
  CV_IMAGE=$old_image "${compose[@]}" up -d --wait --wait-timeout 90 --pull never
elif [[ -z $old_image ]]; then
  "${compose[@]}" stop app
fi
exit 1
