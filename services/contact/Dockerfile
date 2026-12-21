# Service de contact : Node seul, zod comme unique dépendance. Contexte : racine du dépôt
# (docker build -f services/contact/Dockerfile .).
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS deps
RUN npm install --global pnpm@12.23.0
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod --ignore-scripts \
 && mkdir -p /out/node_modules \
 && cp -rL node_modules/zod /out/node_modules/zod

FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33
WORKDIR /app
COPY --from=deps /out/node_modules ./node_modules
# Node lit le TypeScript directement ; seuls les schémas dont le service dépend sont copiés.
RUN echo '{"type":"module"}' > package.json
COPY services/contact/*.ts ./services/contact/
COPY lib/schemas/contact.ts lib/schemas/env.ts lib/schemas/text.ts lib/schemas/url.ts ./lib/schemas/
USER node
ENV NODE_ENV=production PORT=8080
EXPOSE 8080
CMD ["node", "services/contact/server.ts"]
