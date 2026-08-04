# Production image (multi-stage, Next.js standalone output).
# Local development uses Dockerfile.dev instead (volume-mounted `next dev`).

# ---- deps ----
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# The extra install guards against npm skipping platform-specific optional
# deps (npm/cli#4828) — alpine needs the musl builds of the CSS binaries.
RUN npm ci \
    && npm install --no-save lightningcss-linux-x64-musl @tailwindcss/oxide-linux-x64-musl

# ---- builder ----
FROM node:22-alpine AS builder
WORKDIR /app
# NEXT_PUBLIC_* values are inlined into the client bundle AT BUILD TIME, so the
# tenant/API domains must arrive as build args (the CI workflow passes them).
# No *_PORT args: their absence is what switches lib/tenant.ts to https URLs.
ARG NEXT_PUBLIC_BASE_DOMAIN
ARG NEXT_PUBLIC_API_BASE_DOMAIN
ENV NEXT_PUBLIC_BASE_DOMAIN=$NEXT_PUBLIC_BASE_DOMAIN \
    NEXT_PUBLIC_API_BASE_DOMAIN=$NEXT_PUBLIC_API_BASE_DOMAIN
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---- runner ----
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

CMD ["node", "server.js"]
