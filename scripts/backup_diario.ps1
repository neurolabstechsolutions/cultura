# ==============================================================================
# SCRIPT DE RESPALDO DIARIO AUTOMATIZADO - SECRETARÍA DE CULTURA
# ==============================================================================
# Realiza volcado lógico de PostgreSQL y respaldo del bucket MinIO S3

$ErrorActionPreference = "Stop"

$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$BackupDir = Join-Path $PSScriptRoot "..\backups\$Timestamp"
New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " INICIANDO BACKUP DIARIO - SISTEMA DE INVENTARIO CULTURA " -ForegroundColor Cyan
Write-Host " Marca de tiempo: $Timestamp" -ForegroundColor Cyan
Write-Host " Carpeta destino: $BackupDir" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Respaldo de Base de Datos PostgreSQL
Write-Host "`n1. Extrayendo volcado de base de datos PostgreSQL..." -ForegroundColor Yellow
$DumpFile = Join-Path $BackupDir "cultura_inventario_db_$Timestamp.sql"

docker exec -t cultura_postgres pg_dump -U postgres -d cultura_inventario --clean --if-exists --no-owner --no-privileges > $DumpFile

if (Test-Path $DumpFile) {
    $DumpSize = (Get-Item $DumpFile).Length / 1KB
    Write-Host "   ✅ Volcado SQL generado exitosamente ($([Math]::Round($DumpSize, 2)) KB)" -ForegroundColor Green
} else {
    Write-Host "   ❌ Error: No se pudo generar el archivo de respaldo SQL." -ForegroundColor Red
    exit 1
}

# 2. Respaldo de MinIO (Documentos, Fotos, Actas PDF)
Write-Host "`n2. Respaldando volumen multimedia de MinIO..." -ForegroundColor Yellow
$MinioBackupDir = Join-Path $BackupDir "multimedia_minio"
New-Item -ItemType Directory -Force -Path $MinioBackupDir | Out-Null

docker cp cultura_minio:/data/cultura-activos-multimedia $MinioBackupDir

Write-Host "   ✅ Archivos multimedia respaldados exitosamente." -ForegroundColor Green

# 3. Resumen y Retención
Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host " BACKUP COMPLETADO EXITOSAMENTE EN: $BackupDir" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
