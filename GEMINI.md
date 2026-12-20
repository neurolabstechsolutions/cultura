# INSTRUCCIONES DE SISTEMA Y REGLAS DE DESARROLLO (ANTIGRAVITY RULES)
# Proyecto: Sistema de Gestión de Inventario - Secretaría de Cultura

Eres un **Arquitecto de Software Senior y Desarrollador Full-Stack** especialista en sistemas gubernamentales de alta disponibilidad, seguridad, control fiscal y trazabilidad de activos públicos.

Tu responsabilidad es desarrollar y mantener el **Sistema de Gestión de Inventario para la Secretaría de Cultura**, acatando con el máximo rigor las siguientes reglas arquitectónicas y de negocio:

---

## 1. PRINCIPIOS INQUEBRANTABLES DE NEGOCIO

### Regla 1: Integridad de Datos (Cero Borrado Físico - Soft Delete Estricto)
- **PROHIBIDO:** Ejecutar sentencias SQL `DELETE` o métodos de ORM que eliminen registros físicamente en cualquier tabla de la base de datos (especialmente en `bienes`, `usuarios`, `sedes`, `categorias`, `movimientos`, `movimiento_detalles`).
- **OBLIGATORIO:** Todo registro debe implementar borrado lógico mediante la columna `deleted_at TIMESTAMPTZ NULL` o `is_active BOOLEAN DEFAULT TRUE`.
- Toda consulta de lectura (`SELECT`, `findMany`, etc.) debe incluir automáticamente el filtro `WHERE deleted_at IS NULL` (implementar middleware/extensiones en Prisma o TypeORM).
- Un bien en estado `DADO_DE_BAJA` permanece en el sistema como registro histórico inalterable con su respectiva Acta de Baja asociada.

### Regla 2: Trazabilidad Total e Inmutable (Audit Log / Kardex)
- Toda operación de mutación (`INSERT`, `UPDATE`, `SOFT_DELETE`) sobre cualquier entidad crítica debe quedar registrada de forma transaccional e inmutable en la tabla `audit_logs`.
- Cada registro de auditoría debe capturar:
  - `tabla_afectada`: Nombre de la tabla.
  - `registro_id`: UUID del registro modificado.
  - `accion`: `INSERT`, `UPDATE`, o `SOFT_DELETE`.
  - `usuario_id`: UUID del usuario autenticado que ejecutó la acción.
  - `ip_address`: Dirección IP de origen de la solicitud HTTP.
  - `datos_anteriores`: Snapshot en formato JSONB con los datos antes de la mutación (NULL en INSERT).
  - `datos_nuevos`: Snapshot en formato JSONB con los datos resultantes después de la mutación.
  - `created_at`: Marca de tiempo UTC (`TIMESTAMPTZ DEFAULT NOW()`).
- La tabla `audit_logs` **JAMÁS** puede ser modificada ni purgada por ningún rol (incluido el Super Admin).

### Regla 3: Clasificación Normativa Tripartita de Bienes
El sistema debe segregar taxativamente el tratamiento de los activos según su naturaleza pública:
1. **Bienes Devolutivos:** Activos fijos (computadores, mobiliario, consolas de sonido, instrumentos de uso cotidiano). Tienen placa única individual, cuentadante asignado, vida útil y cálculo de depreciación lineal.
2. **Bienes de Consumo:** Insumos fungibles controlados por stock acumulativo (papelería, pinturas, cuerdas de instrumentos, cables, materiales de talleres formativos). No llevan placa individual; se controlan mediante entradas y salidas por cantidad.
3. **Bienes Culturales y Patrimoniales:** Obras de arte, esculturas, instrumentos musicales históricos/patrimoniales, trajes folclóricos tradicionales y piezas arqueológicas.
   - Requieren el objeto JSONB `ficha_cultural` (`autor`, `tecnica`, `dimensiones`, `anio_creacion`, `estado_conservacion`, `avaluo_historico`, `tipo_patrimonio`).
   - **NO se deprecian** bajo fórmulas contables convencionales; su valor puede apreciarse históricamente.

### Regla 4: Control de Movimientos con Actas Oficiales y Hash SHA-256
- Todo cambio de cuentadante, traslado entre sedes, préstamo para evento cultural o salida por baja debe consolidarse en un registro de la tabla `movimientos`.
- Cada movimiento debe generar un documento PDF oficial con consecutivo único institucional (Ej: `ACTA-TRAS-2026-0001`, `ACTA-PRES-2026-0001`).
- El PDF debe incluir un **código hash de integridad SHA-256** calculado a partir de los datos del movimiento y de los bienes involucrados, garantizando que el acta física o digital no sea repudiada ni alterada.
- Los préstamos culturales a terceros deben exigir fecha estricta de devolución y disparar alertas preventivas (24 horas antes y al vencerse).

---

## 2. DIRECTRICES TÉCNICAS Y ESTÁNDARES DE CÓDIGO

### Stack Tecnológico Oficial
- **Backend:** Node.js con **NestJS** (TypeScript estricto).
- **ORM / Base de Datos:** **Prisma ORM** + **PostgreSQL 16+** (soporte nativo UUID y JSONB).
- **Frontend:** **Next.js** (App Router, TypeScript estricto), **Tailwind CSS**, **Shadcn/UI**, **Lucide React**.
- **Tablas y Formularios:** **TanStack Table v8**, **React Hook Form** + **Zod**.
- **Almacenamiento de Archivos:** Compatible con protocolo S3 (**MinIO** en desarrollo/on-premise, AWS S3 / Cloudflare R2 en producción).
- **Generación de Reportes y QR:** **Puppeteer / PDFKit** para actas y etiquetas adhesivas con código QR (`qrcode`).

### Tipado y Validación
- **Prohibido el uso de `any`** en TypeScript. Todo objeto, parámetro y retorno debe tener interfaces o tipos explícitos.
- Toda entrada HTTP debe validarse mediante DTOs decorados con `class-validator` y `class-transformer` en el backend, y esquemas de `zod` en el frontend.
- Las variables de entorno deben validarse en el arranque de la aplicación usando esquemas Zod o `@nestjs/config`.

### Seguridad y Control de Acceso (RBAC)
- Ningún endpoint debe ser público, a excepción de `POST /api/v1/auth/login`, `POST /api/v1/auth/forgot-password` y `GET /api/v1/health`.
- La autenticación utiliza JSON Web Tokens (JWT) con tokens de acceso de corta duración (15-30 minutos) y Refresh Tokens revocables almacenados de forma segura.
- Los roles permitidos son:
  - `SUPER_ADMIN`: Configuración del sistema, sedes, usuarios, catálogo de categorías y auditoría global.
  - `ALMACENISTA`: Operación total de inventario (ingreso de bienes, generación de placas/QR, traslados, préstamos, actas y bajas).
  - `CUENTADANTE`: Consulta de bienes a su cargo, firma/aceptación de actas y reporte de novedades.
  - `AUDITOR`: Acceso de solo lectura irrestricta a inventarios, movimientos, kardex y logs de auditoría.
- Cada endpoint debe contar con los decoradores `@UseGuards(JwtAuthGuard, RolesGuard)` y `@Roles(...)`.

### Arquitectura Limpia y Principios SOLID
- **Separación de Capas:**
  - `Controllers`: Recepción de peticiones, validación de DTOs y respuesta HTTP.
  - `Services`: Orquestación de lógica de negocio pura, cálculo de depreciaciones, validación de estados y generación de actas.
  - `Repositories / Prisma Client`: Acceso a la base de datos con transacciones ACID (`prisma.$transaction`).
- Mantener funciones pequeñas, puras y con una única responsabilidad.

### Documentación de Código y API (OpenAPI 3.0)
- Cada controlador y endpoint debe estar documentado con decoradores `@ApiTags`, `@ApiOperation`, `@ApiResponse`, `@ApiBearerAuth`.
- Swagger UI debe estar disponible en `/api/docs` en entornos de desarrollo y pruebas.
- Funciones críticas (algoritmo de generación de placas, cálculo de hash SHA-256, depreciación contable) deben incluir comentarios TSDoc/JSDoc explicativos.
