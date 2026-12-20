# Déploiement sur le serveur Debian

Ce document décrit l'installation, pas des identifiants : les secrets restent hors du dépôt. Une vérification en lecture seule par un agent ayant l'accès SSH est décrite dans [`verification-serveur.md`](verification-serveur.md).

## Architecture

```
Internet ─443─> nginx de l'HÔTE (existant : TLS, certbot) ─127.0.0.1:8080─> conteneur nginx du site
                                                                              ├ lit /srv/vitrine (lecture seule)
                                                                              └ /api/contact ─> conteneur contact ──> webhook Discord
conteneur builder (éphémère, toutes les 15 min) ──> Discord, GitHub ; écrit /srv/vitrine
```

- **nginx de l'hôte** : seul point d'entrée public. Il termine TLS pour `ez3ki33l.ovh` et `www`, et transmet tout au conteneur. Configuration : [`nginx/outer/ez3ki33l.ovh.conf`](nginx/outer/ez3ki33l.ovh.conf).
- **nginx du site** (conteneur) : HTTP seul, publié sur `127.0.0.1:8080`. Il pose **tous** les en-têtes de sécurité (CSP, HSTS, etc.) ; l'hôte ne doit pas en ajouter pour ce site, sinon ils seraient en double.
- `contact` : utilisateur non root, lecture seule, ne porte que l'URL du webhook.
- `builder` : seul porteur des jetons Discord et GitHub, lancé par `vitrine-build.timer`.
- L'adresse du visiteur arrive jusqu'au service par `X-Real-IP` (écrasé par l'hôte, lu par le conteneur) : la limite de débit s'applique donc par visiteur.

Si le nginx de l'hôte tourne **dans Docker** plutôt que sur l'hôte, `127.0.0.1:8080` ne lui est pas joignable : rattacher le conteneur du site à son réseau et viser `vitrine-nginx-1:80`, ou publier le port sur l'adresse du pont Docker. À décider avant l'étape 5.

## 1. Préparer l'hôte

```sh
apt install docker.io docker-compose-v2 unattended-upgrades fail2ban ufw
dpkg-reconfigure -plow unattended-upgrades
```

- `fail2ban` : activer la prison `sshd` (valeurs par défaut). Pare-feu : 22, 80 et 443 seulement ; le port 8080 n'est publié que sur loopback.
- Journaux (la page de confidentialité promet **14 jours**) :
  - conteneur nginx : pilote `journald`, `MaxRetentionSec=14day` dans `/etc/systemd/journald.conf`, puis `systemctl restart systemd-journald` ;
  - nginx de l'hôte : le journal `/var/log/nginx/ez3ki33l.ovh.access.log` (voir le fichier de configuration) doit tourner chaque jour avec 14 conservations. Exemple `/etc/logrotate.d/ez3ki33l`, à adapter :
    ```
    /var/log/nginx/ez3ki33l.ovh.access.log { daily rotate 14 compress missingok notifempty postrotate nginx -s reopen endscript }
    ```
- Sauvegarde : aucune donnée à sauvegarder (site reconstruit depuis Discord et GitHub). Conserver une copie de `/etc/vitrine/*.env` dans un gestionnaire de secrets.

## 2. Secrets (fichiers 0600, hors dépôt)

```sh
install -d -m 0750 /etc/vitrine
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
```

## 4. Premier démarrage du site

nginx inclut `/srv/vitrine/csp-map.conf`, écrit par le builder : **construire avant de démarrer nginx**.

```sh
cd /opt/vitrine
docker compose -f infra/compose.yaml build
docker compose -f infra/compose.yaml run --rm builder
docker compose -f infra/compose.yaml up -d nginx contact
curl -sI http://127.0.0.1:8080/fr/        # 200 et les huit en-têtes
```

## 5. Brancher le nginx de l'hôte

1. Certificat pour `ez3ki33l.ovh` **et** `www.ez3ki33l.ovh`, avec la méthode déjà utilisée sur ce serveur (par exemple `certbot certonly --webroot -w /var/www/certbot -d ez3ki33l.ovh -d www.ez3ki33l.ovh`). Les DNS `@` et `www` pointent déjà vers le serveur.
2. Copier `infra/nginx/outer/ez3ki33l.ovh.conf` dans la configuration de l'hôte ; adapter le dossier ACME et les chemins de certificats.
3. Vérifier qu'aucun `add_header` du contexte `http` de l'hôte ne s'applique à ce site, puis :
   ```sh
   nginx -t && systemctl reload nginx
   ```
4. `certbot renew --dry-run` : le renouvellement recharge nginx comme pour les autres sites (aucun certificat à copier).

`server_tokens off` (dans ce fichier) s'applique à tout le nginx de l'hôte : c'est voulu, mais il touche les autres sites.

## 6. Planifier la construction

```sh
cp infra/systemd/vitrine-build.* /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now vitrine-build.timer
systemctl list-timers vitrine-build.timer
systemctl start vitrine-build.service && journalctl -u vitrine-build.service -n 30
```

Le service recharge le nginx **du conteneur** après chaque construction réussie (les hachages CSP changent avec le contenu). Une construction en échec ne touche pas au site en ligne.

## 7. Mises à jour

```sh
cd /opt/vitrine && git pull --ff-only
docker compose -f infra/compose.yaml build
docker compose -f infra/compose.yaml up -d nginx contact
```

## Limites connues

- Le réseau `egress` n'est pas filtré : `contact` et `builder` peuvent joindre tout Internet. Docker ne filtre pas par nom de domaine. Pour restreindre à Discord et GitHub, ajouter des règles dans la chaîne `DOCKER-USER` ou un proxy sortant.
- La limite de débit du service est en mémoire : un redémarrage la remet à zéro.
- Les limites de nginx (`limit_req`, 413) répondent avec la page par défaut de nginx, pas avec le message bilingue du service.

## Liste de contrôle de mise en ligne

- [ ] DNS : `@` et `www` en A vers le serveur (présents). `CAA` facultatif. DNSSEC à activer dans la zone OVH. Pas d'AAAA tant que le serveur n'est pas joignable en IPv6.
- [ ] Certificat valide pour `ez3ki33l.ovh` et `www`, `certbot renew --dry-run` réussi.
- [ ] `www` redirige en 301 vers le domaine nu (`curl -sI https://www.ez3ki33l.ovh/`).
- [ ] `curl -sI https://ez3ki33l.ovh/fr/` : les huit en-têtes, chacun une seule fois, pas de numéro de version dans `Server`.
- [ ] Les autres sous-domaines du serveur répondent comme avant.
- [ ] Formulaire : un message de test arrive dans le salon Discord privé.
- [ ] Mozilla Observatory, securityheaders.com et SSL Labs : A+ attendu (HSTS sans `preload`, voir `security-headers.conf`).
- [ ] ZAP baseline contre le site en ligne : aucune alerte moyenne ou plus.
- [ ] Reporter résultats et dates dans la page `/securite`, puis relancer `pnpm exec playwright test --project=nginx`.
- [ ] Décider du sort des anciens sites (Vercel, etc.).
