# ==============================================================================
# Estágio 1: Instalação de dependências
# ==============================================================================
FROM node:20-alpine AS deps
WORKDIR /app

# Copia apenas os manifestos de pacotes para aproveitar o cache de camadas do Docker
COPY package.json package-lock.json ./
RUN npm ci

# ==============================================================================
# Estágio 2: Build da aplicação Next.js
# ==============================================================================
FROM node:20-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Variável pública precisa estar disponível no momento do build para ser embutida no bundle do cliente
ARG NEXT_PUBLIC_API_URL=http://localhost:3001
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}

# Desabilita telemetria do Next.js durante o build
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

# ==============================================================================
# Estágio 3: Imagem final de execução (produção)
# ==============================================================================
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Cria usuário não-root por boas práticas de segurança em containers
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copia apenas os artefatos necessários do build standalone
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
