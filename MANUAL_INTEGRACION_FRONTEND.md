# GUÍA OFICIAL DE INTEGRACIÓN API (BACKEND ⇄ FRONTEND)
## Sistema de Gestión de Inventario y Bienes Culturales - Secretaría de Cultura
**Versión de API:** 1.0.0 (NestJS + Prisma + PostgreSQL 16 + MinIO S3)  
**Fecha:** Noviembre 2026  
**Documentación Interactiva:** [http://localhost:4000/api/docs](http://localhost:4000/api/docs)  
**Especificación OpenAPI 3.0:** Archivo [`openapi-spec.json`](./openapi-spec.json) (listo para importar en Postman, Insomnia o Thunder Client).

---

## 1. PARÁMETROS DE CONEXIÓN Y SERVIDORES

| Servicio | URL Local | Descripción |
| :--- | :--- | :--- |
| **API REST Backend** | `http://localhost:4000/api/v1` | Punto de entrada para todas las peticiones HTTP del frontend. |
| **Swagger UI** | `http://localhost:4000/api/docs` | Consola interactiva para probar endpoints en vivo con JWT. |
| **Storage S3 (MinIO)** | `http://localhost:9010` | Almacenamiento de archivos (fotografías, actas PDF, conceptos técnicos). |
| **Bucket Multimedia** | `cultura-activos-multimedia` | Nombre del bucket público/firmado de activos. |
| **Health Check** | `http://localhost:4000/health` | Estado del servidor (`{"status":"ok","uptime":...}`). |

---

## 2. AUTENTICACIÓN, ROLES Y MANEJO DE TOKENS

### 2.1. Cuentas Semilla para Pruebas en Frontend

| Rol | Correo Institucional | Contraseña | Capacidades en el Frontend |
| :--- | :--- | :--- | :--- |
| **SUPER_ADMIN** | `admin@cultura.gov.co` | `AdminCultura2026!` | Administración total: Sedes, usuarios, categorías y auditoría global. |
| **ALMACENISTA** | `almacen@cultura.gov.co` | `AlmacenCultura2026!` | Operación total: Altas, generación de placas/QR, traslados, préstamos, bajas, paz y salvo, reportes y migración Excel. |
| **CUENTADANTE** | `docente@cultura.gov.co` | `DocenteCultura2026!` | Consulta de activos a su cargo (`/mis-bienes`), semáforo de préstamos y recepción/firma digital de actas. |
| **AUDITOR** | `auditor@cultura.gov.co` | `AuditorCultura2026!` | Acceso de solo lectura irrestricto: Inventarios, movimientos, kardex y visor forense de `audit-logs`. |

### 2.2. Cabecera HTTP Obligatoria
Excepto en rutas públicas, toda petición debe incluir:
```http
Authorization: Bearer <accessToken>
```

### 2.3. Estructura de Respuesta del Login (`POST /api/v1/auth/login`)
```json
{
  "message": "Inicio de sesión exitoso.",
  "usuario": {
    "id": "7d9b...",
    "nombreCompleto": "Roberto Gómez Bolaños",
    "email": "almacen@cultura.gov.co",
    "cargo": "Almacenista General",
    "dependencia": "Dirección Administrativa",
    "rol": "ALMACENISTA"
  },
  "tokens": {
    "accessToken": "eyJhbGciOi...",
    "refreshToken": "eyJhbGciOi...",
    "expiresIn": 900
  }
}
```

> [!NOTE]
> El `accessToken` tiene una vigencia de 15 minutos. Cuando expire (HTTP 401), el frontend debe invocar silenciosamente `POST /api/v1/auth/refresh` enviando el `refreshToken`.

---

## 3. CATÁLOGO DE MÓDULOS Y ENDPOINTS PRINCIPALES

### 3.1. Gestión de Bienes y Activos Culturales (`/api/v1/bienes`)

- **Listado Paginado con Filtros:**
  `GET /api/v1/bienes?page=1&limit=20&search=guitarra&sedeId=...&categoriaId=...&tipoBien=DEVOLUTIVO`
- **Mis Bienes (Cuentadante):**
  `GET /api/v1/bienes/mis-bienes` (Filtra automáticamente por el usuario autenticado).
- **Consulta Pública QR (Sin autenticación):**
  `GET /api/v1/bienes/publico/:id`
  *Diseñada para vista responsive ligera al escanear la etiqueta con un celular.*
- **Descarga de Etiqueta Térmica en PDF:**
  `GET /api/v1/bienes/:id/etiqueta-pdf` -> Retorna binario `application/pdf` con código QR de alta resolución.
- **Subida de Archivos Multimedia (Fotos / Facturas / Conceptos):**
  `POST /api/v1/bienes/:id/archivos` (`multipart/form-data`)
  - Campo `file`: Archivo binario (PNG, JPG, WebP, PDF).
  - Campo `tipoArchivo`: `FOTO`, `FACTURA`, `MANUAL`, `CONCEPTO_TECNICO`.

---

### 3.2. Operaciones, Traslados y Préstamos (`/api/v1/movimientos`)

- **Traslado / Asignación Masiva:**
  `POST /api/v1/movimientos/traslado`
  ```json
  {
    "sedeDestinoId": "uuid-sede",
    "usuarioRecibeId": "uuid-cuentadante-opcional",
    "bienesIds": ["uuid-bien-1", "uuid-bien-2"],
    "motivo": "Dotación para nueva sala de música",
    "observaciones": "Entrega en vehículo oficial"
  }
  ```
  *Genera `numeroActa` (ej: `ACTA-TRAS-2026-00001`), hash SHA-256 y PDF en MinIO.*

- **Préstamo para Festivales Culturales:**
  `POST /api/v1/movimientos/prestamo`
  ```json
  {
    "bienesIds": ["uuid-bien"],
    "externoNombre": "Andrés Felipe Caicedo",
    "externoDocumento": "1098765432",
    "externoTelefono": "3157891234",
    "eventoMotivo": "Festival de Teatro Callejero",
    "fechaLimiteDevolucion": "2026-12-15T18:00:00.000Z",
    "observaciones": "Préstamo con compromiso de devolución"
  }
  ```

- **Semáforo de Préstamos:**
  `GET /api/v1/movimientos/prestamos/semaforo`
  *Retorna resumen y clasificación de cada préstamo en `VERDE` (>24h), `AMARILLO` (<=24h) o `ROJO` (Vencido).*

- **Reintegro con Inspección Física:**
  `POST /api/v1/movimientos/:id/retorno`
  ```json
  {
    "items": [
      {
        "bienId": "uuid-bien",
        "estadoFisico": "BUENO",
        "observacionIndividual": "Retorno en perfecto estado"
      }
    ],
    "observaciones": "Reintegro a bodega central"
  }
  ```

- **Descarga de Acta Oficial en PDF:**
  `GET /api/v1/movimientos/:id/pdf` -> Binario `application/pdf` con el hash SHA-256 impreso en el pie de página.

- **Firma Digital de Aceptación:**
  `POST /api/v1/movimientos/:id/firmar`

---

### 3.3. Bajas de Inventario (`/api/v1/bajas`)

- **Solicitar Baja:** `POST /api/v1/bajas/solicitar`
  ```json
  {
    "bienId": "uuid-bien",
    "motivo": "Circuito quemado irrecuperable",
    "conceptoTecnicoTexto": "Dictamen pericial N° 045"
  }
  ```
- **Aprobar Baja (Comité):** `POST /api/v1/bajas/:bienId/aprobar`
  ```json
  {
    "numeroActaComite": "ACTA-COMITE-2026-005",
    "fechaComite": "2026-11-23T10:00:00.000Z",
    "miembrosComite": ["Secretaria de Cultura", "Control Interno", "Almacenista"],
    "disposicionFinal": "Entrega a gestor RAEE autorizado"
  }
  ```
  *Bloquea irreversiblemente el bien a `DADO_DE_BAJA` y emite `ACTA-BAJA-YYYY-XXXXX`.*
- **Consultar Pendientes:** `GET /api/v1/bajas/pendientes`
- **Consultar Histórico:** `GET /api/v1/bajas/historico`

---

### 3.4. Paz y Salvo de Inventario (`/api/v1/paz-y-salvo`)

- **Consultar Estado de Custodia:**
  `GET /api/v1/paz-y-salvo/consultar/:userId`
  *Retorna `{ pazYSalvo: boolean, totalBienesPendientes: number, bienesPendientes: [...] }`.*
- **Expedir Certificado:**
  `POST /api/v1/paz-y-salvo/generar/:userId`
  *Rechaza con HTTP 400 si tiene pendientes. Si tiene 0 bienes, emite `CERT-PYS-YYYY-XXXXX`, PDF con código QR y Hash SHA-256.*
- **Validación Pública por QR:**
  `GET /api/v1/paz-y-salvo/validar/:codigo` (Público, sin token).

---

### 3.5. Reportes Dinámicos (`/api/v1/reportes`)

Todos los reportes admiten el parámetro de consulta `formato`:
- `formato=json`: Para pintar tablas dinámicas y gráficos interactivos en el frontend.
- `formato=excel`: Descarga directa de libro Excel `.xlsx` formateado con fórmulas contables.

| Reporte | Endpoint | Descripción |
| :--- | :--- | :--- |
| **Inventario General** | `GET /api/v1/reportes/inventario-general?formato=excel` | Consolidado valorizado con sumatorias. |
| **Depreciación Contable** | `GET /api/v1/reportes/depreciacion?formato=excel` | Depreciación mensual y saldos en libros (Devolutivos). |
| **Patrimonio Cultural** | `GET /api/v1/reportes/patrimonio-cultural?formato=excel` | Censo de obras de arte, autor, técnica y avalúo. |
| **Kardex Histórico** | `GET /api/v1/reportes/kardex/:bienId` | Hoja de vida y trazabilidad completa del activo. |

---

### 3.6. Migración e Ingesta Masiva (`/api/v1/migracion`)

- **Descargar Plantilla Excel:**
  `GET /api/v1/migracion/plantilla` -> Descarga `.xlsx` con hojas de catálogo de sedes y categorías.
- **Validación Dry-Run (Previsualización):**
  `POST /api/v1/migracion/validar` (`multipart/form-data`, campo `file`)
  *Retorna semáforo `{ puedeImportar: boolean, totalFilas: number, erroresCount: number, errores: [...] }` para mostrar alertas antes de guardar.*
- **Importación Masiva Definitiva:**
  `POST /api/v1/migracion/importar` (`multipart/form-data`, campo `file`)
  *Ejecuta carga transaccional por lotes con autogeneración de placas.*

---

## 4. ESTÁNDAR DE RESPUESTAS Y CÓDIGOS DE ERROR

El backend implementa un filtro global uniforme para todos los errores:
```json
{
  "statusCode": 400,
  "timestamp": "2026-11-23T20:38:24.058Z",
  "path": "/api/v1/bienes",
  "method": "POST",
  "error": {
    "message": "Los bienes de categoría CULTURAL requieren diligenciar la ficha técnica patrimonial (autor, técnica, etc.).",
    "error": "Bad Request",
    "statusCode": 400
  }
}
```

### Códigos de Estado Frecuentes
- `200 OK` / `201 Created`: Operación exitosa.
- `400 Bad Request`: Error de validación de datos (ej. bien cultural sin ficha, fecha pasada, activo en préstamo no transferible).
- `401 Unauthorized`: Token ausente, inválido o expirado.
- `403 Forbidden`: El rol del usuario no tiene permisos suficientes para este endpoint.
- `404 Not Found`: Recurso no encontrado (activo, sede, usuario o movimiento inexistente).
- `423 Locked`: Cuenta bloqueada temporalmente por 30 minutos tras 5 intentos fallidos consecutivos de login.
