FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /srv/crewlio
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY backend/package.json backend/package.json
COPY packages/utils/package.json packages/utils/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
COPY apps/mobile/package.json apps/mobile/package.json
COPY apps/web/package.json apps/web/package.json
RUN pnpm --filter @crewlio/backend... install --frozen-lockfile
COPY backend ./backend
COPY packages/utils ./packages/utils
COPY apps/web/index.html ./apps/web/index.html
COPY apps/web/src ./apps/web/src
RUN pnpm --filter @crewlio/backend prisma:generate && pnpm --filter @crewlio/backend build
RUN mkdir -p /var/lib/crewlio/uploads && chown -R node:node /var/lib/crewlio
ENV NODE_ENV=production WEB_ROOT=/srv/crewlio/apps/web UPLOAD_DIR=/var/lib/crewlio/uploads PORT=4000
USER node
EXPOSE 4000
WORKDIR /srv/crewlio/backend
CMD ["/bin/sh", "-c", "node node_modules/prisma/build/index.js migrate deploy --schema prisma/schema.prisma && exec node dist/src/server.js"]
CMD ["node", "dist/src/server.js"]
