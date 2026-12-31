FROM nginx:1.29-alpine AS nginx
COPY nginx.conf /etc/nginx/bootstrap.conf
COPY deploy/nginx.sh /etc/nginx/serve.sh
COPY deploy/access.conf /etc/nginx/access.conf
RUN mkdir /releases && chmod 0777 /releases
ENTRYPOINT ["sh","/etc/nginx/serve.sh"]

FROM node:24-bookworm-slim AS dependencies
WORKDIR /atelier
ENV NEXT_TELEMETRY_DISABLED=1 PAYLOAD_TELEMETRY_DISABLED=true
RUN npm install -g pnpm@11.25.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/cms/package.json apps/cms/
COPY apps/storefront/package.json apps/storefront/
COPY apps/worker/package.json apps/worker/
COPY packages/public/package.json packages/public/
RUN pnpm install --frozen-lockfile

FROM dependencies AS base
COPY tsconfig.base.json ./
COPY packages/public packages/public
COPY apps/cms apps/cms
ENV NODE_ENV=production DATA_DIR=/data

FROM base AS cms
RUN PAYLOAD_SECRET=build-only pnpm --filter @atelier/cms build
CMD ["pnpm","--filter","@atelier/cms","start"]

FROM base AS worker
COPY apps/worker apps/worker
COPY apps/storefront apps/storefront
CMD ["pnpm","--filter","@atelier/worker","start"]
