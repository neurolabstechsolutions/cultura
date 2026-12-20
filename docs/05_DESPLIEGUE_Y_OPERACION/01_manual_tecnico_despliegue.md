# MANUAL TÉCNICO Y GUÍA DE DESPLIEGUE
## Sistema de Gestión de Inventario - Secretaría de Cultura
**Destinatarios:** Equipo de Infraestructura y TIC de la Secretaría de Cultura  
**Versión:** 1.0  

---

## 1. REQUISITOS DEL SISTEMA

### 1.1. Servidor de Producción / Staging Recomendado
- **Sistema Operativo:** Ubuntu Server 22.04 LTS / 24.04 LTS o Debian 12 (compatible con Windows Server vía WSL2 o Docker Desktop).
- **Procesador (CPU):** 4 vCPUs (x86_64).
- **Memoria RAM:** 8 GB mínimo (16 GB recomendado para alto tráfico en eventos).
- **Almacenamiento:** 100 GB SSD NVMe (con partición dedicada para backups y datos de MinIO).
- **Conectividad:** IP pública estática con certificado SSL/TLS (Let's Encrypt o certificado wildcard institucional).

### 1.2. Software Preinstalado Requerido
- **Docker Engine:** Versión 24.0+
- **Docker Compose:** Versión 2.20+
- **Node.js (para desarrollo local):** Versión 20 LTS
- **Git:** Versión 2.30+

---

## 2. ARQUITECTURA DE CONTENEDORES (DOCKER)

La plataforma se despliega como un conjunto de servicios orquestados en una red interna privada:

```
+----------------------------------------------------------------------------------+
| RED DOCKER PRIVADA (cultura_network)                                             |
|                                                                                  |
|  [cultura_web]         [cultura_api]           [cultura_postgres] [cultura_minio]|
|  Next.js (Puerto 3000)  NestJS (Puerto 4000)   PostgreSQL 16      MinIO S3       |
|                                                (Puerto 5432)      (9000 / 9001)  |
+----------------------------------------------------------------------------------+
```

---

## 3. PASO A PASO DE INSTALACIÓN Y PUESTA EN MARCHA

### Paso 1: Clonar el Repositorio
```bash
git clone https://github.com/secretaria-cultura/sistema-inventario.git
cd sistema-inventario
```

### Paso 2: Configurar las Variables de Entorno
Copiar la plantilla de variables de entorno y ajustar los valores con contraseñas seguras de producción:
```bash
cp .env.example .env
```

Parámetros obligatorios en `.env`:
```env
# Configuración de Base de Datos
POSTGRES_USER=cultura_admin
POSTGRES_PASSWORD=DefinirPasswordSegura2026!
POSTGRES_DB=cultura_inventario_db
POSTGRES_PORT=5432
DATABASE_URL=postgresql://cultura_admin:DefinirPasswordSegura2026!@cultura_postgres:5432/cultura_inventario_db?schema=public

# Seguridad JWT
JWT_ACCESS_SECRET=GenerarClaveAleatoriaMinimo64CaracteresAlphaNumericos!
JWT_REFRESH_SECRET=GenerarClaveAleatoriaMinimo64CaracteresAlphaNumericosParaRefresh!
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Almacenamiento MinIO / S3
MINIO_ROOT_USER=minio_cultura_admin
MINIO_ROOT_PASSWORD=DefinirMinioPasswordSegura2026!
MINIO_PORT=9000
MINIO_CONSOLE_PORT=9001
S3_ENDPOINT=http://cultura_minio:9000
S3_BUCKET_NAME=cultura-activos-multimedia
S3_ACCESS_KEY=minio_cultura_admin
S3_SECRET_KEY=DefinirMinioPasswordSegura2026!
S3_REGION=us-east-1

# URLs de la Aplicación
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Paso 3: Levantar los Contenedores Base
```bash
docker compose up -d cultura_postgres cultura_minio
```
Verificar que los servicios estén activos:
```bash
docker compose ps
```

### Paso 4: Ejecutar Migraciones de Base de Datos y Seed Inicial
Desde el contenedor de backend o localmente con Node.js:
```bash
# Ejecutar las migraciones declarativas de Prisma
npx prisma migrate deploy

# Cargar los datos maestros (Sedes, Categorías y Super Admin inicial)
npx ts-node prisma/seed.ts
```

### Paso 5: Levantar la Suite Completa
```bash
docker compose up -d --build
```

---

## 4. VERIFICACIÓN DEL DESPLIEGUE Y HEALTH CHECKS

Una vez desplegado, comprobar el estado operativo de los servicios accediendo a los siguientes endpoints:

1. **Health Check Backend:**
   - URL: `GET http://localhost:4000/api/v1/health`
   - Respuesta esperada: `{"status":"ok","database":"connected","storage":"connected"}`
2. **Documentación Swagger / OpenAPI:**
   - URL: `http://localhost:4000/api/docs`
3. **Consola Web de MinIO:**
   - URL: `http://localhost:9001` (ingresar con las credenciales `MINIO_ROOT_USER`).
4. **Aplicación Web Frontend:**
   - URL: `http://localhost:3000`

---

## 5. MANTENIMIENTO, LOGS Y RESOLUCIÓN DE INCIDENTES

### Visualización de Logs en Tiempo Real
```bash
# Logs del backend NestJS
docker compose logs -f cultura_api

# Logs de la base de datos PostgreSQL
docker compose logs -f cultura_postgres

# Logs del servidor de almacenamiento MinIO
docker compose logs -f cultura_minio
```

### Reinicio Seguro de Servicios
```bash
docker compose restart cultura_api cultura_web
```

### Actualización de Versión de la Aplicación
```bash
git pull origin main
docker compose build cultura_api cultura_web
docker compose up -d cultura_api cultura_web
```
