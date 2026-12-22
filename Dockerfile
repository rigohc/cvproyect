# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

FROM dependencies AS build
ARG PUBLIC_GITHUB_USERNAME=rigohc
ARG PUBLIC_TURNSTILE_SITE_KEY
ARG PUBLIC_WEB3FORMS_ACCESS_KEY
ARG CV_PUBLIC_HOSTNAME
COPY astro.config.mjs tsconfig.json tokens.css ./
COPY public ./public
COPY src ./src
RUN ASTRO_DEPLOY_TARGET=node ASTRO_TELEMETRY_DISABLED=1 npm run build

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=dependencies --chown=node:node /app/node_modules ./node_modules
USER node
EXPOSE 4321
CMD ["node", "dist/server/entry.mjs"]
