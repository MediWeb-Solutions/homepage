FROM node:24-alpine AS base

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

WORKDIR /app

RUN npm install --global pnpm@12.14.0

FROM base AS build

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build && pnpm prune --prod

FROM node:24-alpine AS runtime

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

WORKDIR /app

COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/build ./build
COPY --from=build --chown=node:node /app/package.json ./package.json

# Blogginnholdet leses fra disk ved runtime (se src/lib/server/blog.ts), ikke
# ved bygg — det er det som gjor at admin-editoren kan skrive innlegg.
#
# Katalogen opprettes her med node-eierskap slik at et persistent volum montert
# paa samme sti arver eierskapet ved forste oppstart. Ellers ville volumet vaert
# root-eid og editoren kunne ikke skrive.
COPY --from=build --chown=node:node /app/src/content/blogg ./content-seed
RUN mkdir -p ./src/content/blogg && chown -R node:node ./src/content/blogg

COPY --chown=node:node docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["node", "build"]
