# Déploiement sur le serveur Debian

Ce document décrit l'installation, pas des identifiants : les secrets restent hors du dépôt. Une vérification en lecture seule par un agent ayant l'accès SSH est décrite dans [`verification-serveur.md`](verification-serveur.md).

## Architecture

```
Internet ─443─> nginx de l'HÔTE (existant : TLS, certbot) ─127.0.0.1:8081─> conteneur nginx du site
                                                                              ├ lit /srv/vitrine (lecture seule)
                                                                              └ /api/contact ─> conteneur contact ──> webhook Discord
conteneur builder (éphémère, toutes les 15 min) ──> Discord, GitHub ; écrit /srv/vitrine
```

- **nginx de l'hôte** : seul point d'entrée public. Il termine TLS pour `ez3ki33l.ovh` et `www`, et transmet tout au conteneur. Configuration : [`nginx/outer/ez3ki33l.ovh.http.conf`](nginx/outer/ez3ki33l.ovh.http.conf) (port 80, avant le certificat) puis [`nginx/outer/ez3ki33l.ovh.https.conf`](nginx/outer/ez3ki33l.ovh.https.conf) (TLS, après).
- **nginx du site** (conteneur) : HTTP seul, publié sur `127.0.0.1:8081`. Il pose **tous** les en-têtes de sécurité (CSP, HSTS, etc.) ; l'hôte ne doit pas en ajouter pour ce site, sinon ils seraient en double.
- `contact` : utilisateur non root, lecture seule, ne porte que l'URL du webhook de contact et celle du webhook d'alerte.
- `builder` : seul porteur des jetons Discord et GitHub (et du webhook d'alerte), lancé par `vitrine-build.timer`.
- L'adresse du visiteur arrive jusqu'au service par `X-Real-IP` (écrasé par l'hôte, lu par le conteneur) : la limite de débit s'applique donc par visiteur.

## 1. Préparer l'hôte

Rien à installer : Docker, Compose, certbot, le pare-feu et la rétention de journald (14 jours) sont déjà en place. Ne pas installer `ufw`, qui remplacerait le pare-feu.

Vérifier que le port du site est libre : `ss -ltn | grep ':8081'` (sinon choisir un autre port et le reporter dans `VITRINE_BIND` et dans `proxy_pass`).

Le nginx de l'hôte écrit le journal du site dans `/var/log/vitrine/` (et non `/var/log/nginx/`, déjà tourné avec 14 conservations, donc 15 jours de fichiers). La page de confidentialité promet 14 jours :

```sh
install -d -m 0755 /var/log/vitrine
cat > /etc/logrotate.d/vitrine <<'ROT'
/var/log/vitrine/*.log {
    daily
    rotate 13
    compress
    missingok
    postrotate
        [ -s /run/nginx.pid ] && kill -USR1 "$(cat /run/nginx.pid)"
    endscript
}
ROT
```

Ne pas ajouter `notifempty` : un journal vide ne serait pas tourné, et les anciens fichiers resteraient au-delà de 14 jours.

Le nginx du conteneur n'enregistre aucune visite ; seules ses erreurs, rares, vont dans journald avec l'adresse du visiteur. journald supprime des fichiers entiers : pour que rien ne dépasse 14 jours, ces fichiers doivent changer chaque jour (réglage commun à tout le serveur) :

```sh
install -d /etc/systemd/journald.conf.d
printf '[Journal]\nMaxFileSec=1day\n' > /etc/systemd/journald.conf.d/vitrine.conf
systemctl restart systemd-journald
```

Aucune donnée à sauvegarder (site reconstruit depuis Discord et GitHub). Conserver une copie de `/etc/vitrine/*.env` dans un gestionnaire de secrets.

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
DISCORD_ALERT_WEBHOOK_URL=https://discord.com/api/webhooks/...   # facultatif : contenu pris en charge ou refusé, construction en échec
GITHUB_LOGIN=EZ3ki33l
GITHUB_TOKEN=...           # conseillé, lecture du public uniquement : sans lui, GitHub limite à 60 requêtes par heure
SITE_ORIGIN=https://ez3ki33l.ovh
```

`/etc/vitrine/contact.env` :

```
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...
DISCORD_ALERT_WEBHOOK_URL=https://discord.com/api/webhooks/...   # facultatif, le même que builder.env : message de contact non livré
ALLOWED_ORIGIN=https://ez3ki33l.ovh
```

Alertes envoyées, une fois chacune : nouveau contenu publié, message refusé (avec la raison), construction en échec (la suivante seulement après une réussite). `contact` signale chaque message qu'il n'a pas pu livrer, sans son contenu. Un conteneur `builder` qui ne démarre pas du tout n'envoie rien : voir `journalctl -u vitrine-build.service`.

Créer le webhook d'alerte dans un salon **différent** de celui du contenu : le builder n'y lit que les 200 derniers messages, alertes comprises.

Conseils : un bot dédié en lecture seule, un jeton GitHub limité au public, et pour le webhook un salon **différent** de celui des alertes de sécurité du serveur.

## 3. Installer le code et les dossiers

```sh
git clone https://github.com/EZ3ki33l/EZ3book.git /srv/docker/ez3book
install -d -o 1000 -g 1000 -m 0755 /srv/vitrine   # écrit par le builder (uid node), lu par nginx
```

## 4. Premier démarrage du site

nginx inclut `/srv/vitrine/csp-map.conf`, écrit par le builder : **construire avant de démarrer nginx**.

```sh
cd /srv/docker/ez3book
docker compose -f infra/compose.yaml --profile build build
docker compose -f infra/compose.yaml run --rm builder
docker compose -f infra/compose.yaml up -d nginx contact
curl -sI http://127.0.0.1:8081/fr/        # 200 et les huit en-têtes
```

## 5. Brancher le nginx de l'hôte

Dans cet ordre (le bloc 443 sans certificat fait échouer `nginx -t` et peut bloquer les autres sites) :

1. **Port 80 :** copier `ez3ki33l.ovh.http.conf` dans `sites-available/` (lien dans `sites-enabled/`), puis `nginx -t && systemctl reload nginx`.
2. **Certificat**, avec le greffon nginx sans réécriture des fichiers. Le crochet recharge nginx à chaque renouvellement (`certonly` ne le fait pas seul) :
   ```sh
   certbot certonly --nginx --deploy-hook "systemctl reload nginx" -d ez3ki33l.ovh -d www.ez3ki33l.ovh
   ```
3. **TLS :** copier `ez3ki33l.ovh.https.conf` de la même façon, puis `nginx -t && systemctl reload nginx`.
4. `certbot renew --dry-run`.

Sous nginx 1.22, `http2` sur une ligne `listen` s'applique à tout le port : les autres sites servis sur 443 passeront aussi en HTTP/2.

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
cd /srv/docker/ez3book && git pull --ff-only
docker compose -f infra/compose.yaml --profile build build
docker compose -f infra/compose.yaml run --rm builder
docker compose -f infra/compose.yaml up -d --force-recreate nginx contact
```

- `--profile build` : sans lui, l'image du `builder` n'est pas reconstruite et le site reste à l'ancienne version.
- `--force-recreate` : sans lui, nginx garde l'ancien `vitrine.conf` (un fichier monté seul n'est pas relu après `git pull`).
- Si `infra/nginx/outer/` ou `infra/systemd/` ont changé, refaire les copies des sections 5 et 6.

## Limites connues

- Le réseau `egress` n'est pas filtré : `contact` et `builder` peuvent joindre tout Internet. Docker ne filtre pas par nom de domaine. Pour restreindre à Discord (dont `cdn.discordapp.com`, images des badges) et GitHub, ajouter des règles dans la chaîne `DOCKER-USER` ou un proxy sortant.
- Les erreurs survenues avant que nginx ne sache quel site est demandé (échec TLS, par exemple) vont dans le journal général de l'hôte, tourné à part.
- La limite de débit du service est en mémoire : un redémarrage la remet à zéro.
- Les limites de nginx (`limit_req`, 413) répondent avec la page par défaut de nginx, pas avec le message bilingue du service.

## Liste de contrôle de mise en ligne

- [ ] DNS : `@` et `www` en A vers le serveur, DNSSEC actif (en place). Pas d'AAAA tant que le site n'écoute pas en IPv6 côté DNS. `CAA` facultatif.
- [ ] Certificat valide pour `ez3ki33l.ovh` et `www`, `certbot renew --dry-run` réussi.
- [ ] `www` redirige en 301 vers le domaine nu (`curl -sI https://www.ez3ki33l.ovh/`).
- [ ] `curl -sI https://ez3ki33l.ovh/fr/` : les huit en-têtes, chacun une seule fois, pas de numéro de version dans `Server`.
- [ ] Les autres sous-domaines du serveur répondent comme avant (relever leurs codes **avant** de recharger nginx).
- [ ] Formulaire : un message de test arrive dans le salon Discord privé.
- [ ] Mozilla Observatory, securityheaders.com et SSL Labs : A+ attendu (HSTS sans `preload`, voir `security-headers.conf`).
- [ ] ZAP baseline contre le site en ligne : aucune alerte moyenne ou plus.
- [ ] Reporter résultats et dates dans la page `/securite`, puis relancer `pnpm exec playwright test --project=nginx`.
