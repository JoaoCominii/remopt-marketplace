# ==============================================================================
# Dockerfile do Backend (Multi-stage build)
#
# Por que multi-stage build?
# - No estágio 1 (builder), instalamos todas as dependências (incluindo devDependencies
#   como TypeScript) e compilamos o código TS para JS em dist/.
# - No estágio 2 (runner), copiamos apenas as dependências de produção e o dist/,
#   gerando uma imagem final muito menor, mais segura e mais rápida para subir.
# ==============================================================================

# --- Estágio 1: Build ---
FROM node:22-alpine AS builder

WORKDIR /app

# Copia os manifestos primeiro para aproveitar o cache de camadas do Docker:
# se package.json não mudar, o Docker reutiliza o npm ci sem baixar tudo de novo.
COPY package*.json ./
RUN npm ci

# Copia o código-fonte e compila TypeScript -> JavaScript (dist/)
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# --- Estágio 2: Produção ---
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

# Instala somente dependências de produção (sem typescript, tsx, @types/*)
COPY package*.json ./
RUN npm ci --omit=dev

# Copia apenas o código compilado do estágio anterior
COPY --from=builder /app/dist ./dist

EXPOSE 3001

CMD ["node", "dist/server.js"]
