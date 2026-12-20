# MATRIZ DE SEGURIDAD RBAC Y POLÍTICA DE RESPALDO (BACKUPS)
## Sistema de Gestión de Inventario - Secretaría de Cultura
**Versión:** 1.0  
**Estándar de Seguridad:** ISO/IEC 27001 & OWASP ASVS v4.0  

---

## 1. CONTROL DE ACCESO BASADO EN ROLES (RBAC)

El sistema define cuatro perfiles operacionales con segregación estricta de funciones.

### 1.1. Perfiles de Usuario
1. **`SUPER_ADMIN` (Administrador de TIC):** Responsable de la infraestructura, administración de cuentas de usuario, roles, sedes, configuración global de categorías y consulta de logs de auditoría técnica. No opera el inventario en el día a día.
2. **`ALMACENISTA` (Coordinador de Almacén e Inventarios):** Operador con control total sobre los activos: altas, asignación de placas, emisión de etiquetas QR, traslados entre sedes, autorización de préstamos para eventos, registro de mantenimientos, trámite de bajas y emisión de actas oficiales.
3. **`CUENTADANTE` (Funcionario / Docente / Gestor Cultural):** Titular responsable de los bienes entregados a su cargo. Puede consultar exclusivamente su inventario personal asignado, aceptar/firmar actas de entrega digitales, reportar novedades físicas (daños, pérdidas) y solicitar traslados.
4. **`AUDITOR` (Control Interno / Revisoría Fiscal / Contraloría):** Perfil de solo lectura transversal. Tiene visibilidad sobre la totalidad de los bienes, movimientos históricos (kardex), actas emitidas con verificación de hash SHA-256, reportes financieros y pistas inmutables de auditoría (`audit_logs`). No tiene permisos de mutación (`INSERT`, `UPDATE`, `DELETE`).

---

### 1.2. Matriz Detallada de Permisos por Recurso y Operación

| Recurso / Módulo | Operación Técnica | Endpoint REST | SUPER_ADMIN | ALMACENISTA | CUENTADANTE | AUDITOR |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| **Autenticación** | Iniciar sesión | `POST /auth/login` | ✅ | ✅ | ✅ | ✅ |
| | Renovar sesión | `POST /auth/refresh` | ✅ | ✅ | ✅ | ✅ |
| | Cerrar sesión | `POST /auth/logout` | ✅ | ✅ | ✅ | ✅ |
| **Usuarios** | Listar usuarios | `GET /usuarios` | ✅ | ✅ (Lectura) | ❌ | ✅ (Lectura) |
| | Crear usuario | `POST /usuarios` | ✅ | ❌ | ❌ | ❌ |
| | Modificar usuario | `PATCH /usuarios/:id` | ✅ | ❌ | ❌ | ❌ |
| | Desactivar cuenta | `DELETE /usuarios/:id` | ✅ (Soft Delete)| ❌ | ❌ | ❌ |
| **Sedes** | Listar sedes | `GET /sedes` | ✅ | ✅ | ✅ | ✅ |
| | Crear / Modificar | `POST, PATCH /sedes` | ✅ | ❌ | ❌ | ❌ |
| **Categorías** | Listar categorías | `GET /categorias` | ✅ | ✅ | ✅ | ✅ |
| | Crear / Modificar | `POST, PATCH /categorias`| ✅ | ❌ | ❌ | ❌ |
| **Bienes (General)** | Consultar inventario | `GET /bienes` | ✅ | ✅ | ❌ (Solo asignados)| ✅ |
| | Ver ficha de bien | `GET /bienes/:id` | ✅ | ✅ | ✅ (Si es suyo) | ✅ |
| | Registrar bien | `POST /bienes` | ❌ | ✅ | ❌ | ❌ |
| | Editar datos bien | `PATCH /bienes/:id` | ❌ | ✅ | ❌ | ❌ |
| | Carga masiva Excel | `POST /bienes/importar`| ❌ | ✅ | ❌ | ❌ |
| | Generar etiqueta QR| `GET /bienes/:id/qr-pdf`| ✅ | ✅ | ❌ | ✅ (Ver) |
| **Bienes (Propios)** | Consultar asignados | `GET /bienes/mis-bienes` | ✅ | ✅ | ✅ | ❌ |
| **Movimientos** | Listar actas | `GET /movimientos` | ✅ | ✅ | ✅ (Donde participe)| ✅ |
| | Crear traslado | `POST /movimientos/traslado` | ❌ | ✅ | ❌ | ❌ |
| | Crear préstamo | `POST /movimientos/prestamo` | ❌ | ✅ | ❌ | ❌ |
| | Retorno de préstamo | `POST /movimientos/retorno` | ❌ | ✅ | ❌ | ❌ |
| | Descargar acta PDF | `GET /movimientos/:id/pdf` | ✅ | ✅ | ✅ | ✅ |
| | Firmar acta digital | `POST /movimientos/:id/firmar` | ❌ | ✅ (Entrega) | ✅ (Recepción) | ❌ |
| **Bajas** | Solicitar baja | `POST /bajas/solicitar` | ❌ | ✅ | ❌ | ❌ |
| | Aprobar baja | `POST /bajas/aprobar` | ❌ | ✅ (Comité) | ❌ | ❌ |
| **Paz y Salvo** | Consultar estado | `GET /paz-y-salvo/:userId`| ✅ | ✅ | ✅ (Propio) | ✅ |
| | Expedir PDF oficial | `POST /paz-y-salvo/:userId`| ✅ | ✅ | ❌ | ❌ |
| **Auditoría** | Consultar audit_logs | `GET /audit-logs` | ✅ | ❌ | ❌ | ✅ |
| | Comparar JSON diff | `GET /audit-logs/:id/diff` | ✅ | ❌ | ❌ | ✅ |

---

## 2. POLÍTICA DE GESTIÓN DE SESIONES Y TOKENS JWT

1. **Access Token:**
   - Algoritmo: HMAC-SHA256 (HS256) o RSA-SHA256 (RS256).
   - Tiempo de Vida: 15 minutos exactos.
   - Contenido del Payload:
     ```json
     {
       "sub": "b2f67e41-091a-4a22-9213-90d12e9b8123",
       "email": "almacen@cultura.gov.co",
       "rol": "ALMACENISTA",
       "nombre": "Carlos Alberto Restrepo",
       "iat": 1774350000,
       "exp": 1774350900
     }
     ```
2. **Refresh Token:**
   - Tiempo de Vida: 7 días calendario.
   - Almacenamiento: Base de datos hasheado, con rotación en cada renovación para evitar ataques de repetición.
   - Envío al cliente: Cookie HTTP-Only con banderas `Secure`, `SameSite=Strict`.

---

## 3. POLÍTICA DE COPIAS DE SEGURIDAD (BACKUP) Y RECUPERACIÓN ANTE DESASTRES (DRP)

### 3.1. Métricas de Resiliencia Institucional
- **RPO (Recovery Point Objective):** < 24 horas (máxima pérdida de datos admisible en caso de catástrofe).
- **RTO (Recovery Time Objective):** < 2 horas (tiempo máximo para restaurar y tener el sistema operativo).

### 3.2. Estrategia de Copias de Seguridad de la Base de Datos (PostgreSQL)
1. **Volcado Diario Automatizado:**
   - Ejecutado mediante tarea programada (cron) a las 01:00 AM (hora local).
   - Herramienta: `pg_dump` con formato comprimido `.custom` o `.sql.gz`.
   - Script de respaldo (`backup_postgres.sh`):
     ```bash
     #!/bin/bash
     FECHA=$(date +"%Y%m%d_%H%M%S")
     DESTINO="/var/backups/postgres/cultura_db_${FECHA}.sql.gz"
     docker exec -t cultura_postgres pg_dump -U postgres cultura_db | gzip > "$DESTINO"
     # Retención de 30 días locales
     find /var/backups/postgres/ -type f -name "*.sql.gz" -mtime +30 -delete
     ```
2. **Copia Fuera de Sitio (Off-site Backup):**
   - El archivo generado se sincroniza de inmediato hacia una ubicación de almacenamiento aislada o nube institucional (ej. AWS S3 Glacier o servidor de contingencia de la Alcaldía).

### 3.3. Respaldo de Almacenamiento de Archivos (MinIO / S3)
- Las imágenes, facturas y actas firmadas almacenadas en MinIO se respaldan diariamente mediante replicación continua de buckets (`mc mirror --watch /data s3_replica/data`).
- Todos los archivos cuentan con inmutabilidad habilitada (Object Locking / WORM) para las actas en PDF generadas, garantizando que no puedan ser sobreescritas.

### 3.4. Pruebas Semestrales de Restauración (Drills)
Cada 6 meses, el equipo de TIC de la Secretaría de Cultura ejecutará una prueba de restauración en un ambiente aislado para certificar:
- Tiempo real de levantamiento del dump.
- Integridad referencial de las tablas de inventario.
- Verificación del 100% de los hashes SHA-256 de las actas históricas almacenadas.
