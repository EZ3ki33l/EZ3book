#!/usr/bin/env bash
# Sert out/ avec la vraie configuration nginx, en TLS autosigné, sur 127.0.0.1:4174.
# `up` démarre le conteneur et attend qu'il réponde ; `down` l'arrête (global-setup Playwright).
set -euo pipefail
cd "$(dirname "$0")/.."
name=vitrine-nginx-test
docker rm -f "$name" >/dev/null 2>&1 || true
[ "${1:-up}" = down ] && exit 0

gen=.generated/nginx-test
mkdir -p "$gen/tls"
[ -f "$gen/tls/fullchain.pem" ] || openssl req -x509 -newkey rsa:2048 -nodes -days 30 \
  -subj "/CN=ez3ki33l.ovh" -keyout "$gen/tls/privkey.pem" -out "$gen/tls/fullchain.pem" 2>/dev/null
chmod 644 "$gen/tls/"*.pem
node scripts/csp-hashes.ts out "$gen/csp-map.conf" >/dev/null

# Image épinglée par étiquette ici, par empreinte dans l'infra de production (tâche 16).
docker run -d --rm --init --name "$name" -p 127.0.0.1:4174:443 \
  -v "$PWD/infra/nginx:/etc/nginx/vitrine:ro" \
  -v "$PWD/infra/nginx/vitrine.conf:/etc/nginx/conf.d/default.conf:ro" \
  -v "$PWD/$gen/tls:/etc/nginx/tls:ro" \
  -v "$PWD/$gen/csp-map.conf:/srv/vitrine/csp-map.conf:ro" \
  -v "$PWD/out:/srv/vitrine/current:ro" \
  nginx:stable-alpine >/dev/null
for _ in $(seq 50); do
  curl -ksf -o /dev/null https://127.0.0.1:4174/fr/ && exit 0
  sleep 0.2
done
echo "nginx ne répond pas" >&2
docker logs "$name" >&2
exit 1
