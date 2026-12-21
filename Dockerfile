# syntax=docker/dockerfile:1.7

# ==========================================
# Stage 1: Install dependencies with Bun 1.x
# ==========================================
FROM oven/bun:1-alpine AS deps

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# ==========================================
# Stage 2: Build SvelteKit adapter-node bundle
# ==========================================
FROM oven/bun:1-alpine AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN bun run build

# ==========================================
# Stage 3: Install production-only dependencies
# ==========================================
FROM oven/bun:1-alpine AS prod-deps

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

# ==========================================
# Stage 4: Minimal non-root distroless Bun runtime
# Fallback (if a Node-specific runtime edge case ever appears):
#   FROM gcr.io/distroless/nodejs22-debian12:nonroot AS runner
#   (and change ENTRYPOINT/CMD to ["build/index.js"] and HEALTHCHECK to node -e)
# ==========================================
FROM oven/bun:1-distroless AS runner

WORKDIR /app

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000

COPY --from=builder --chown=65532:65532 /app/build ./build
COPY --from=prod-deps --chown=65532:65532 /app/node_modules ./node_modules
COPY --from=builder --chown=65532:65532 /app/package.json ./package.json

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD ["/usr/local/bin/bun", "-e", "fetch('http://127.0.0.1:3000/healthz').then(r => process.exit(r.status < 500 ? 0 : 1)).catch(() => process.exit(1))"]

USER 65532:65532
ENTRYPOINT ["/usr/local/bin/bun"]
CMD ["build/index.js"]
