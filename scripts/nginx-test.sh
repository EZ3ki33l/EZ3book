#!/usr/bin/env bash
# Reproduit la production : un nginx « hôte » (infra/nginx/outer, TLS autosigné) devant le conteneur du site.
#   https://127.0.0.1:4174  proxy de l'hôte        http://127.0.0.1:4177  son port 80
#   http://127.0.0.1:4178   conteneur du site (publié sur loopback, comme VITRINE_BIND)
# `up` démarre et attend ; `down` arrête (global-setup Playwright).
set -euo pipefail
cd "$(dirname "$0")/.."
name=vitrine-nginx-test
net=vitrine-test
image=nginx:stable-alpine@sha256:83cc137be6094da4a311e2882a048eb15d463ff06250f4c05dd611d27468bdce
# Version du nginx de l'hôte en production (Debian 12).
outer_image=nginx:1.22-alpine@sha256:8745c93f1a1c33a8ec8c82707b9bb1c8fe9ebf2b5d82e9480e78625d809855a1
docker rm -f "$name" "$name-contact" "$name-outer" >/dev/null 2>&1 || true
[ "${1:-up}" = down ] && { docker network rm "$net" >/dev/null 2>&1 || true; exit 0; }

gen=.generated/nginx-test
mkdir -p "$gen/tls"
[ -f "$gen/tls/fullchain.pem" ] || openssl req -x509 -newkey rsa:2048 -nodes -days 30 \
  -subj "/CN=ez3ki33l.ovh" -keyout "$gen/tls/privkey.pem" -out "$gen/tls/fullchain.pem" 2>/dev/null
chmod 644 "$gen/tls/"*.pem
node scripts/csp-hashes.ts out "$gen/csp-map.conf" >/dev/null

# Configuration de l'hôte, avec les seuls changements que le poste de test impose (ports, certificats).
# `server_tokens off` est déjà dans le nginx.conf de l'hôte.
{ echo 'server_tokens off;'; cat infra/nginx/outer/ez3ki33l.ovh.http.conf infra/nginx/outer/ez3ki33l.ovh.https.conf; } |
  sed -e '/listen \[::\]/d' -e 's|listen 443 ssl http2;|listen 4174 ssl http2;|' \
      -e 's|listen 80;|listen 4177;|' \
      -e 's|127.0.0.1:8081|127.0.0.1:4178|' \
      -e 's|/etc/letsencrypt/live/ez3ki33l.ovh/|/etc/nginx/tls/|' \
      -e 's|/var/log/vitrine/ez3ki33l.ovh.access.log|/dev/stdout|' > "$gen/outer.conf"

# Réseau défini par l'utilisateur : seul il fournit le résolveur 127.0.0.11, comme en production.
docker network inspect "$net" >/dev/null 2>&1 || docker network create "$net" >/dev/null
docker run -d --rm --name "$name-contact" --network "$net" --network-alias contact \
  -v "$PWD/infra/nginx/test/contact-stub.conf:/etc/nginx/conf.d/default.conf:ro" \
  "$image" >/dev/null
docker run -d --rm --init --name "$name" --network "$net" -p 127.0.0.1:4178:80 \
  -v "$PWD/infra/nginx:/etc/nginx/vitrine:ro" \
  -v "$PWD/infra/nginx/vitrine.conf:/etc/nginx/conf.d/default.conf:ro" \
  -v "$PWD/$gen/csp-map.conf:/srv/vitrine/csp-map.conf:ro" \
  -v "$PWD/out:/srv/vitrine/current:ro" \
  "$image" >/dev/null
# Réseau hôte : atteint le conteneur du site par son port publié, comme le nginx de l'hôte en production.
docker run -d --rm --init --name "$name-outer" --network host \
  -v "$PWD/$gen/outer.conf:/etc/nginx/conf.d/default.conf:ro" \
  -v "$PWD/$gen/tls:/etc/nginx/tls:ro" \
  "$outer_image" >/dev/null
for _ in $(seq 50); do
  # Laisse passer les changements d'interfaces créés par Docker : Chrome les signale par ERR_NETWORK_CHANGED.
  curl -ksf -o /dev/null https://127.0.0.1:4174/fr/ && { sleep 2; exit 0; }
  sleep 0.2
done
echo "nginx ne répond pas" >&2
docker logs "$name" "$name-outer" >&2
exit 1
