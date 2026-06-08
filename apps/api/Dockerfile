# Multi-stage build for the NestJS API
FROM node:20-alpine AS builder
RUN apk add --no-cache openssl libc6-compat
RUN corepack enable
WORKDIR /repo

# Install workspace deps (api + shared)
COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api
RUN pnpm install --frozen-lockfile || pnpm install

# Build shared then api
RUN pnpm --filter @finanzas360/shared build \
  && pnpm --filter @finanzas360/api prisma:generate \
  && pnpm --filter @finanzas360/api build

FROM node:20-alpine AS runner
RUN apk add --no-cache openssl libc6-compat
WORKDIR /repo
ENV NODE_ENV=production
# Preserve the pnpm layout so the symlinks under apps/api/node_modules
# (reflect-metadata, @finanzas360/shared, etc.) keep resolving into the
# .pnpm store at /repo/node_modules/.pnpm.
COPY --from=builder /repo/node_modules ./node_modules
COPY --from=builder /repo/packages/shared/dist ./packages/shared/dist
COPY --from=builder /repo/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /repo/packages/shared/node_modules ./packages/shared/node_modules
COPY --from=builder /repo/apps/api/node_modules ./apps/api/node_modules
COPY --from=builder /repo/apps/api/dist ./apps/api/dist
COPY --from=builder /repo/apps/api/package.json ./apps/api/package.json
COPY --from=builder /repo/apps/api/prisma ./apps/api/prisma
WORKDIR /repo/apps/api
EXPOSE 3000
CMD ["node", "dist/main.js"]
