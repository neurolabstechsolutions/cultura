# ==============================================================================
# DOCKERFILE MULTI-STAGE OPTIMIZADO - SECRETARÍA DE CULTURA (BACKEND API)
# ==============================================================================

# ------------------------------------------------------------------------------
# ETAPA 1: Construcción y Compilación (Builder)
# ------------------------------------------------------------------------------
FROM node:20-alpine AS builder

WORKDIR /app

# Instalar dependencias de compilación para paquetes nativos (bcrypt)
RUN apk add --no-cache python3 make g++

COPY package*.json ./
COPY prisma ./prisma/

RUN npm install

COPY tsconfig*.json ./
COPY nest-cli.json ./
COPY src ./src/

# Generar cliente Prisma y compilar NestJS
RUN npx prisma generate
RUN npm run build

# ------------------------------------------------------------------------------
# ETAPA 2: Entorno Ligero de Producción (Runner)
# ------------------------------------------------------------------------------
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

# Usuario no root para seguridad gubernamental
RUN addgroup -S cultura && adduser -S cultura -G cultura

COPY package*.json ./
COPY prisma ./prisma/

# Instalar únicamente dependencias de producción
RUN npm install --only=production && npx prisma generate

# Copiar artefactos compilados desde el builder
COPY --from=builder /app/dist ./dist

# Asignar permisos al usuario no privilegiado
RUN chown -R cultura:cultura /app

USER cultura

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:4000/health || exit 1

CMD ["node", "dist/src/main.js"]
