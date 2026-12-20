# Déploiement sur le serveur Debian

Ce document décrit l'installation, pas des identifiants : les secrets restent hors du dépôt.

## Architecture

```
Internet ─80/443─> conteneur nginx ──réseau interne──> conteneur contact ──> webhook Discord
                       │ lit /srv/vitrine (lecture seule)
                       └ certificats : /etc/vitrine/tls
conteneur builder (éphémère, toutes les 15 min) ──> Discord, GitHub ; écrit /srv/vitrine
```

- `nginx` : aucun secret, système de fichiers en lecture seule, `cap_drop: ALL` (hors liaison de port).
- `contact` : utilisateur non root, lecture seule, ne porte que l'URL du webhook.
- `builder` : seul porteur des jetons Discord et GitHub, lancé par `vitrine-build.timer`.

## 0. Décision préalable : ports 80 et 443

Ce serveur héberge déjà d'autres sites. **Un seul processus peut écouter sur 80 et 443.** Deux cas :

1. Rien d'autre n'écoute sur 80/443 : laisser les ports par défaut.
2. Un reverse proxy existant les occupe : décaler les ports publiés (`NGINX_HTTP_BIND=127.0.0.1:8080`, `NGINX_HTTPS_BIND=127.0.0.1:8443` dans `/etc/vitrine/compose.env`) et faire transmettre `ez3ki33l.ovh` et `www.ez3ki33l.ovh` par ce proxy. Si le proxy termine TLS lui-même, il faut adapter `infra/nginx/vitrine.conf` (aujourd'hui TLS dans le conteneur) : à décider avant de continuer.

Vérifier : `ss -ltnp | grep -E ':(80|443)\b'`.

## 1. Préparer l'hôte

```sh
apt install docker.io docker-compose-v2 unattended-upgrades fail2ban ufw certbot
dpkg-reconfigure -plow unattended-upgrades
ufw default deny incoming && ufw allow OpenSSH && ufw allow 80,443/tcp && ufw enable
```

- `fail2ban` : activer la prison `sshd` (valeurs par défaut).
- Pare-feu : seuls 22, 80 et 443 en entrée. Docker contourne `ufw` pour les ports publiés : ne publier que ce que `compose.yaml` publie.
- Journaux : nginx écrit dans journald (pilote `journald`). La page de confidentialité promet **14 jours** : régler `MaxRetentionSec=14day` dans `/etc/systemd/journald.conf`, puis `systemctl restart systemd-journald`.
- Sauvegarde : il n'y a aucune donnée à sauvegarder (site reconstruit depuis Discord et GitHub). Conserver une copie de `/etc/vitrine/*.env` dans un gestionnaire de secrets.

## 2. Secrets (fichiers 0600, hors dépôt)

```sh
install -d -m 0750 /etc/vitrine /etc/vitrine/tls
install -m 0600 /dev/null /etc/vitrine/builder.env
install -m 0600 /dev/null /etc/vitrine/contact.env
```

`/etc/vitrine/builder.env` :

```
DISCORD_BOT_TOKEN=...      # bot en lecture seule
DISCORD_CHANNEL_ID=...
DISCORD_OWNER_ID=...       # seul auteur accepté
GITHUB_LOGIN=EZ3ki33l
GITHUB_TOKEN=...           # facultatif, lecture du public uniquement
SITE_ORIGIN=https://ez3ki33l.ovh
```

`/etc/vitrine/contact.env` :

```
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...
ALLOWED_ORIGIN=https://ez3ki33l.ovh
```

## 3. Installer le code et les dossiers

```sh
git clone https://github.com/EZ3ki33l/vitrine.git /opt/vitrine
install -d -o 1000 -g 1000 -m 0755 /srv/vitrine   # écrit par le builder (uid node), lu par nginx
install -d -m 0755 /srv/acme
```

## 4. Certificat TLS

nginx a besoin d'un certificat pour démarrer, et certbot a besoin de nginx pour le défi : on amorce avec un certificat autosigné.

```sh
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj "/CN=ez3ki33l.ovh" \
  -keyout /etc/vitrine/tls/privkey.pem -out /etc/vitrine/tls/fullchain.pem
# Premier site : sans csp-map.conf, nginx ne démarre pas (voir étape 5).
```

Après le démarrage (étape 5) :

```sh
certbot certonly --webroot -w /srv/acme -d ez3ki33l.ovh -d www.ez3ki33l.ovh
cat > /etc/letsencrypt/renewal-hooks/deploy/vitrine.sh <<'HOOK'
#!/bin/sh
d=/etc/letsencrypt/live/ez3ki33l.ovh
install -m 0644 "$d/fullchain.pem" /etc/vitrine/tls/fullchain.pem
install -m 0640 "$d/privkey.pem" /etc/vitrine/tls/privkey.pem
docker compose -f /opt/vitrine/infra/compose.yaml exec -T nginx nginx -s reload
HOOK
chmod +x /etc/letsencrypt/renewal-hooks/deploy/vitrine.sh
certbot renew --dry-run
```

## 5. Première construction, puis démarrage

nginx inclut `/srv/vitrine/csp-map.conf`, écrit par le builder : **construire avant de démarrer nginx**.

```sh
cd /opt/vitrine
docker compose -f infra/compose.yaml build
docker compose -f infra/compose.yaml run --rm builder
docker compose -f infra/compose.yaml up -d nginx contact
```

## 6. Planifier la construction

```sh
cp infra/systemd/vitrine-build.* /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now vitrine-build.timer
systemctl list-timers vitrine-build.timer
systemctl start vitrine-build.service && journalctl -u vitrine-build.service -n 30
```

Le service recharge nginx après chaque construction réussie (les hachages CSP changent avec le contenu). Une construction en échec ne touche pas au site en ligne.

## 7. Mises à jour

```sh
cd /opt/vitrine && git pull --ff-only
docker compose -f infra/compose.yaml build
docker compose -f infra/compose.yaml up -d nginx contact
```

## Limites connues

- Le réseau `egress` n'est pas filtré : `contact` et `builder` peuvent joindre tout Internet. Docker ne filtre pas par nom de domaine. Pour restreindre à Discord et GitHub, ajouter des règles dans la chaîne `DOCKER-USER` ou un proxy sortant.
- La limite de débit du service est en mémoire : un redémarrage la remet à zéro.

## Liste de contrôle de mise en ligne

- [ ] DNS : `@` et `www` en A vers le serveur (présents). Ajouter un enregistrement `CAA` si souhaité. DNSSEC à activer dans la zone OVH. Pas d'AAAA tant que le serveur n'est pas joignable en IPv6.
- [ ] Certificat valide pour `ez3ki33l.ovh` et `www`, `certbot renew --dry-run` réussi.
- [ ] `www` redirige en 301 vers le domaine nu (test : `curl -sI https://www.ez3ki33l.ovh/`).
- [ ] `curl -sI https://ez3ki33l.ovh/fr/` : les huit en-têtes présents, pas de numéro de version dans `Server`.
- [ ] Formulaire : un message de test arrive dans le salon Discord privé.
- [ ] Mozilla Observatory, securityheaders.com et SSL Labs : A+ attendu (HSTS sans `preload`, voir `security-headers.conf`).
- [ ] ZAP baseline contre le site en ligne : aucune alerte moyenne ou plus.
- [ ] Reporter résultats et dates dans la page `/securite`, puis relancer `pnpm exec playwright test --project=nginx`.
- [ ] Décider du sort des anciens sites (Vercel, etc.).
