# Global build args (must be re-declared in each stage that uses them).
# VITE_CONVEX_URL is inlined into the bundle by Vite at build time AND read
# at runtime by src/lib/auth-server.ts, so it is needed in BOTH the builder
# and the runner stages.
ARG VITE_CONVEX_URL
ARG VITE_CONVEX_SITE_URL
ARG VITE_APP_URL

# ── Stage 1: Install dependencies ────────────────────────────────────
FROM oven/bun:1 AS deps
WORKDIR /app
COPY package.json bun.lock* bun.lockb* ./
RUN bun install --frozen-lockfile || bun install

# ── Stage 2: Build ───────────────────────────────────────────────────
FROM oven/bun:1 AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Re-declare the global ARGs and promote them to ENV so Vite inlines
# import.meta.env.VITE_* into the client + SSR bundle during the build.
ARG VITE_CONVEX_URL
ARG VITE_CONVEX_SITE_URL
ARG VITE_APP_URL
ENV VITE_CONVEX_URL=$VITE_CONVEX_URL \
    VITE_CONVEX_SITE_URL=$VITE_CONVEX_SITE_URL \
    VITE_APP_URL=$VITE_APP_URL \
    DEPLOY_TARGET=vps
RUN bun run build

# ── Stage 3: Production-only dependencies ────────────────────────────
# The SSR bundle (dist/server/server.js) externalises packages like react,
# so node_modules must be present at runtime. Install production deps only
# (no devDependencies) to keep the final image lean.
FROM oven/bun:1 AS prod-deps
WORKDIR /app
COPY package.json bun.lock* bun.lockb* ./
RUN bun install --production --frozen-lockfile || bun install --production

# ── Stage 4: Run ─────────────────────────────────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app
# Re-declare the global ARGs so they can be baked into the runtime env.
# src/lib/auth-server.ts reads these from process.env at runtime.
# (A platform-level runtime env var of the same name will override these.)
ARG VITE_CONVEX_URL
ARG VITE_CONVEX_SITE_URL
ENV NODE_ENV=production \
    VITE_CONVEX_URL=$VITE_CONVEX_URL \
    VITE_CONVEX_SITE_URL=$VITE_CONVEX_SITE_URL
RUN addgroup --system --gid 1001 app && adduser --system --uid 1001 app
COPY --from=builder --chown=app:app /app/dist ./dist
COPY --from=builder --chown=app:app /app/server-node.mjs ./server-node.mjs
COPY --from=prod-deps --chown=app:app /app/node_modules ./node_modules
COPY --chown=app:app package.json ./package.json
USER app
EXPOSE 3000
ENV PORT=3000 HOSTNAME="0.0.0.0"
CMD ["node", "server-node.mjs"]
