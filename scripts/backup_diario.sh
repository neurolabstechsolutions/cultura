#!/bin/bash
# ==============================================================================
# SCRIPT DE RESPALDO DIARIO AUTOMATIZADO - SECRETARÍA DE CULTURA (LINUX/BASH)
# ==============================================================================
set -e

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="./backups/${TIMESTAMP}"
mkdir -p "${BACKUP_DIR}"

echo "=========================================================="
echo " INICIANDO BACKUP DIARIO - SISTEMA DE INVENTARIO CULTURA"
echo " Fecha y hora: ${TIMESTAMP}"
echo " Destino: ${BACKUP_DIR}"
echo "=========================================================="

# 1. Respaldo PostgreSQL
echo "1. Ejecutando pg_dump en contenedor PostgreSQL..."
DUMP_FILE="${BACKUP_DIR}/cultura_inventario_db_${TIMESTAMP}.sql"
docker exec -t cultura_postgres pg_dump -U postgres -d cultura_inventario --clean --if-exists --no-owner --no-privileges > "${DUMP_FILE}"
echo "   ✅ Base de datos respaldada en ${DUMP_FILE}"

# 2. Respaldo MinIO S3
echo "2. Copiando archivos multimedia de MinIO..."
MINIO_DIR="${BACKUP_DIR}/multimedia_minio"
mkdir -p "${MINIO_DIR}"
docker cp cultura_minio:/data/cultura-activos-multimedia "${MINIO_DIR}/"
echo "   ✅ Multimedia respaldada con éxito."

# 3. Compresión en tar.gz
echo "3. Comprimiendo paquete consolidado de respaldo..."
tar -czf "./backups/cultura_backup_${TIMESTAMP}.tar.gz" -C "./backups" "${TIMESTAMP}"
rm -rf "${BACKUP_DIR}"

echo "=========================================================="
echo " ✅ BACKUP EXITOSO: ./backups/cultura_backup_${TIMESTAMP}.tar.gz"
echo "=========================================================="
