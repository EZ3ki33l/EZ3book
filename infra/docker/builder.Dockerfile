# Job de construction : lit Discord et GitHub, lance `next build`, bascule le site. Éphémère, non root.
# Contexte : racine du dépôt (docker build -f infra/docker/builder.Dockerfile .).
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33

RUN npm install --global pnpm@12.23.0 \
 && mkdir /app && chown node:node /app
USER node
WORKDIR /app

COPY --chown=node:node package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY --chown=node:node . .

ENV NEXT_TELEMETRY_DISABLED=1 \
    RELEASES_DIR=/srv/vitrine
CMD ["node", "scripts/build-site.ts"]
