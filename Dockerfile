# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS build-base
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY client/package.json client/package.json
COPY server/package.json server/package.json

FROM build-base AS build
RUN --mount=type=cache,target=/root/.npm npm ci
COPY client client
COPY server server
RUN npm run build
RUN node --import tsx --test server/test/authorization.test.mjs server/test/categories.test.mjs

FROM build-base AS production-deps
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --workspace=server

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production \
    PORT=8000 \
    DATA_DIR=/data
WORKDIR /app
COPY --from=production-deps /app/node_modules ./node_modules
COPY --from=build /app/server/package.json ./server/package.json
COPY --from=build /app/server/dist ./server/dist
COPY --from=build /app/client/dist ./client/dist
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 8000
VOLUME ["/data"]
CMD ["node", "server/dist/index.js"]
