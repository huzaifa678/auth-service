FROM node:22-alpine@sha256:0a7108bf6c7bf5de370ffb1a3ed6be93d405b43ff159f681a8d18c0e2bc2e402 AS deps
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.28.2 --activate

# Build on the SAME libc as the runtime (alpine/musl). bcrypt and the Prisma engines
# are native: built against glibc (node:22) they do not run on the musl runtime, which
# made the db-migrate Job's `prisma migrate deploy` try to fetch a musl schema engine
# at runtime and fail (no egress; node_modules is root-owned and the Job runs as UID
# 10001). musl toolchain + openssl let bcrypt compile and Prisma fetch musl engines
# here, baked into the image.
RUN apk add --no-cache python3 make g++ openssl

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

RUN pnpm install --frozen-lockfile
FROM node:22-alpine@sha256:0a7108bf6c7bf5de370ffb1a3ed6be93d405b43ff159f681a8d18c0e2bc2e402 AS build
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.28.2 --activate

# openssl is needed for `prisma generate` to resolve/download the musl engines.
RUN apk add --no-cache openssl

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN pnpm exec prisma generate
FROM node:22-alpine@sha256:0a7108bf6c7bf5de370ffb1a3ed6be93d405b43ff159f681a8d18c0e2bc2e402 AS runtime
WORKDIR /app

# Patch OS packages. openssl is required by the Prisma schema engine at runtime
# (`prisma migrate deploy` in the db-migrate Job links against libssl).
RUN apk add --no-cache openssl && apk upgrade --no-cache

ENV NODE_ENV=production

RUN addgroup -S appgroup && adduser -S appuser -G appgroup

RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
    /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/prisma ./prisma
# Prisma 7 reads the Migrate datasource URL from prisma.config.ts (no longer from
# the schema's datasource `url`), so the db-migrate Job's `prisma migrate deploy`
# needs this file present in the image's /app working dir.
COPY --from=build /app/prisma.config.ts ./prisma.config.ts
COPY --from=build /app/src ./src
COPY --from=build /app/index.js ./index.js
COPY --from=build /app/logger.js ./logger.js
COPY --from=build /app/tracing.js ./tracing.js
COPY --from=build /app/package.json ./package.json

USER appuser

EXPOSE 8080
EXPOSE 4001

CMD ["node", "index.js"]
