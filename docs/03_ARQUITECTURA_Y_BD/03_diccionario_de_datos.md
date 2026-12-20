# DICCIONARIO DE DATOS TÉCNICO Y DE NEGOCIO
## Sistema de Gestión de Inventario - Secretaría de Cultura
**Motor de Base de Datos:** PostgreSQL 16+  
**Versión:** 1.0  

---

### ÍNDICE DE TABLAS
1. [Tabla: `sedes`](#1-tabla-sedes)
2. [Tabla: `usuarios`](#2-tabla-usuarios)
3. [Tabla: `categorias`](#3-tabla-categorias)
4. [Tabla: `bienes`](#4-tabla-bienes)
5. [Tabla: `bien_archivos`](#5-tabla-bien_archivos)
6. [Tabla: `movimientos`](#6-tabla-movimientos)
7. [Tabla: `movimiento_detalles`](#7-tabla-movimiento_detalles)
8. [Tabla: `audit_logs`](#8-tabla-audit_logs)

---

### 1. TABLA: `sedes`
Almacena los centros de costo físicos y descentralizados donde se encuentran o a donde pueden ser trasladados los bienes.

| Columna | Tipo de Dato | Nulo | Restricciones | Valor Defecto | Descripción de Negocio |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | UUID | NO | PK | `gen_random_uuid()` | Identificador universal único de la sede. |
| `nombre` | VARCHAR(150) | NO | | | Nombre oficial (ej. Casa de la Cultura Norte). |
| `codigo` | VARCHAR(20) | NO | UNIQUE | | Código alfanumérico administrativo (ej. `SEDE-CCNORTE`). |
| `direccion` | TEXT | SÍ | | | Dirección física completa. |
| `telefono` | VARCHAR(50) | SÍ | | | Teléfono de contacto de la sede. |
| `responsable_nombre` | VARCHAR(150) | SÍ | | | Nombre del encargado administrativo de la sede. |
| `is_active` | BOOLEAN | NO | | `TRUE` | Estado operativo de la sede. |
| `created_at` | TIMESTAMPTZ | NO | | `NOW()` | Fecha y hora UTC de creación. |
| `updated_at` | TIMESTAMPTZ | NO | | `NOW()` | Fecha y hora UTC de última modificación. |
| `deleted_at` | TIMESTAMPTZ | SÍ | | `NULL` | Borrado lógico (marca temporal de eliminación). |

---

### 2. TABLA: `usuarios`
Gestiona los accesos al sistema, cuentadantes de bienes y personal auditor.

| Columna | Tipo de Dato | Nulo | Restricciones | Valor Defecto | Descripción de Negocio |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | UUID | NO | PK | `gen_random_uuid()` | Identificador único del usuario. |
| `numero_documento` | VARCHAR(30) | NO | UNIQUE | | Cédula de ciudadanía o documento de identidad oficial. |
| `nombre_completo` | VARCHAR(150) | NO | | | Nombres y apellidos completos del funcionario o contratista. |
| `email` | VARCHAR(150) | NO | UNIQUE | | Correo electrónico institucional (usado para login). |
| `password_hash` | TEXT | NO | | | Hash criptográfico de la contraseña (Argon2id o Bcrypt). |
| `telefono` | VARCHAR(50) | SÍ | | | Teléfono celular de contacto. |
| `cargo` | VARCHAR(100) | SÍ | | | Cargo público (ej. Docente de Cuerdas, Almacenista General). |
| `dependencia` | VARCHAR(100) | SÍ | | | Área asignada (ej. Dirección de Artes, Red de Bibliotecas). |
| `rol` | VARCHAR(30) | NO | CHECK (`SUPER_ADMIN`, `ALMACENISTA`, `CUENTADANTE`, `AUDITOR`) | | Rol asignado bajo el modelo RBAC. |
| `is_active` | BOOLEAN | NO | | `TRUE` | Estado de la cuenta de usuario. |
| `failed_login_attempts` | INT | NO | | `0` | Contador de intentos fallidos de login consecutivos. |
| `locked_until` | TIMESTAMPTZ | SÍ | | `NULL` | Marca de tiempo hasta la cual la cuenta está bloqueada por fuerza bruta. |
| `created_at` | TIMESTAMPTZ | NO | | `NOW()` | Fecha de registro. |
| `updated_at` | TIMESTAMPTZ | NO | | `NOW()` | Fecha de última edición. |
| `deleted_at` | TIMESTAMPTZ | SÍ | | `NULL` | Marca de borrado lógico. |

---

### 3. TABLA: `categorias`
Clasificación tributaria, contable y funcional de los activos de la Secretaría.

| Columna | Tipo de Dato | Nulo | Restricciones | Valor Defecto | Descripción de Negocio |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | UUID | NO | PK | `gen_random_uuid()` | Identificador único de categoría. |
| `nombre` | VARCHAR(100) | NO | | | Nombre descriptivo de la categoría. |
| `descripcion` | TEXT | SÍ | | | Alcance de bienes comprendidos. |
| `tipo_bien` | VARCHAR(30) | NO | CHECK (`DEVOLUTIVO`, `CONSUMO`, `CULTURAL`) | | Naturaleza del activo según la normativa pública. |
| `vida_util_meses` | INT | NO | | `0` | Meses de vida útil para depreciación contable (0 en consumo o cultura). |
| `codigo_contable` | VARCHAR(50) | SÍ | | | Código contable institucional para enlace con Hacienda. |
| `is_active` | BOOLEAN | NO | | `TRUE` | Habilitada para asignación de nuevos bienes. |
| `created_at` | TIMESTAMPTZ | NO | | `NOW()` | Fecha de registro. |
| `updated_at` | TIMESTAMPTZ | NO | | `NOW()` | Fecha de última edición. |

---

### 4. TABLA: `bienes` (Tabla Maestra)
Hoja de vida integral de cada activo físico o patrimonial.

| Columna | Tipo de Dato | Nulo | Restricciones | Valor Defecto | Descripción de Negocio |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | UUID | NO | PK | `gen_random_uuid()` | Identificador universal del activo. |
| `placa_inventario` | VARCHAR(50) | NO | UNIQUE | | Placa oficial institucional (ej. `SEC-CULT-2026-00042`). |
| `serial_fabricante` | VARCHAR(100) | SÍ | | | Número de serie estampado por la fábrica (ej. en consolas o pianos). |
| `nombre` | VARCHAR(200) | NO | | | Nombre del bien (ej. Saxofón Alto Mib Yamaha YAS-280). |
| `descripcion` | TEXT | SÍ | | | Características físicas detalladas, accesorios y color. |
| `marca` | VARCHAR(100) | SÍ | | | Marca comercial del fabricante. |
| `modelo` | VARCHAR(100) | SÍ | | | Modelo técnico del bien. |
| `categoria_id` | UUID | NO | FK -> `categorias(id)` | | Enlace a la categoría correspondiente. |
| `sede_actual_id` | UUID | NO | FK -> `sedes(id)` | | Ubicación física actual del activo. |
| `cuentadante_actual_id`| UUID | SÍ | FK -> `usuarios(id)` | `NULL` | Funcionario legalmente responsable (NULL si está en bodega central). |
| `estado_fisico` | VARCHAR(30) | NO | CHECK (`EXCELENTE`, `BUENO`, `REGULAR`, `MALO`, `INSERVIBLE`) | | Condición material y funcional actual. |
| `estado_operativo` | VARCHAR(30) | NO | CHECK (`DISPONIBLE`, `ASIGNADO`, `EN_PRESTAMO`, `EN_MANTENIMIENTO`, `EN_PROCESO_BAJA`, `DADO_DE_BAJA`, `PERDIDO_HURTADO`) | | Estado en el flujo de trabajo institucional. |
| `valor_adquisicion` | NUMERIC(15,2)| NO | | `0.00` | Costo histórico de compra o avalúo pericial inicial. |
| `valor_residual` | NUMERIC(15,2)| NO | | `0.00` | Valor residual estimado al final de la vida útil. |
| `fecha_adquisicion` | DATE | NO | | | Fecha de ingreso o factura de compra. |
| `numero_factura_contrato`| VARCHAR(100)| SÍ | | | Número de contrato o factura comercial de adquisición. |
| `proveedor_nombre` | VARCHAR(150)| SÍ | | | Razón social del proveedor o donante. |
| `ficha_cultural` | JSONB | SÍ | | `NULL` | Objeto estructurado para bienes patrimoniales (`autor`, `tecnica`, `dimensiones`, `anio_creacion`, `estado_conservacion`, `avaluo_historico`). |
| `cantidad_stock` | INT | NO | | `1` | Stock disponible (1 en devolutivos y culturales; > 1 en consumo). |
| `qr_code_url` | TEXT | SÍ | | | Enlace o ruta del código QR generado. |
| `created_at` | TIMESTAMPTZ | NO | | `NOW()` | Fecha de alta en el sistema. |
| `updated_at` | TIMESTAMPTZ | NO | | `NOW()` | Fecha de última modificación. |
| `deleted_at` | TIMESTAMPTZ | SÍ | | `NULL` | Borrado lógico (nunca se borra físicamente). |

---

### 5. TABLA: `bien_archivos`
Expediente digital multimedia asociado al bien (fotografías, facturas, conceptos técnicos).

| Columna | Tipo de Dato | Nulo | Restricciones | Valor Defecto | Descripción de Negocio |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | UUID | NO | PK | `gen_random_uuid()` | Identificador del archivo. |
| `bien_id` | UUID | NO | FK -> `bienes(id)` | | Activo al que pertenece el archivo. |
| `tipo_archivo` | VARCHAR(30) | NO | CHECK (`FOTO`, `FACTURA`, `MANUAL`, `CONCEPTO_TECNICO`, `OTRO`) | | Tipología del documento adjunto. |
| `nombre_original` | VARCHAR(255) | NO | | | Nombre original del archivo subido. |
| `mime_type` | VARCHAR(100) | NO | | | Tipo MIME (ej. `image/webp`, `application/pdf`). |
| `tamanio_bytes` | BIGINT | NO | | | Tamaño del archivo en bytes. |
| `url_storage` | TEXT | NO | | | Identificador de objeto o URL en MinIO/S3. |
| `subido_por` | UUID | NO | FK -> `usuarios(id)` | | Funcionario que realizó la carga. |
| `created_at` | TIMESTAMPTZ | NO | | `NOW()` | Marca temporal de subida. |

---

### 6. TABLA: `movimientos`
Kardex y registro oficial de traslados, préstamos, asignaciones y bajas con actas oficiales.

| Columna | Tipo de Dato | Nulo | Restricciones | Valor Defecto | Descripción de Negocio |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | UUID | NO | PK | `gen_random_uuid()` | Identificador único del movimiento. |
| `numero_acta` | VARCHAR(50) | NO | UNIQUE | | Consecutivo oficial del acta (ej. `ACTA-TRAS-2026-00015`). |
| `tipo_movimiento` | VARCHAR(30) | NO | CHECK (`INGRESO`, `ASIGNACION`, `TRASLADO`, `PRESTAMO`, `DEVOLUCION_PRESTAMO`, `BAJA`) | | Naturaleza de la operación física o jurídica. |
| `sede_origen_id` | UUID | SÍ | FK -> `sedes(id)` | `NULL` | Sede desde donde sale el activo. |
| `sede_destino_id` | UUID | SÍ | FK -> `sedes(id)` | `NULL` | Sede que recibe el activo. |
| `usuario_entrega_id`| UUID | NO | FK -> `usuarios(id)` | | Funcionario que entrega o autoriza. |
| `usuario_recibe_id` | UUID | SÍ | FK -> `usuarios(id)` | `NULL` | Cuentadante o funcionario receptor (NULL en préstamos externos). |
| `externo_nombre` | VARCHAR(150)| SÍ | | | Nombre del solicitante externo en préstamos comunitarios. |
| `externo_documento`| VARCHAR(50) | SÍ | | | Cédula del solicitante externo. |
| `externo_telefono` | VARCHAR(50) | SÍ | | | Teléfono del solicitante externo. |
| `evento_motivo` | TEXT | SÍ | | | Justificación cultural del préstamo o traslado. |
| `fecha_limite_devolucion`| TIMESTAMPTZ| SÍ | | `NULL` | Fecha máxima de retorno en préstamos para eventos. |
| `fecha_devolucion_real` | TIMESTAMPTZ| SÍ | | `NULL` | Fecha y hora real en que se devolvieron los bienes a bodega. |
| `observaciones` | TEXT | SÍ | | | Notas de inspección o novedades. |
| `acta_pdf_url` | TEXT | SÍ | | | Ruta del archivo PDF generado en MinIO/S3. |
| `firmado_digitalmente` | BOOLEAN | NO | | `FALSE` | Bandera que certifica aceptación mediante OTP o firma electrónica. |
| `hash_integridad` | VARCHAR(64) | NO | | | Hash criptográfico SHA-256 de integridad del acta. |
| `created_at` | TIMESTAMPTZ | NO | | `NOW()` | Fecha y hora UTC del movimiento. |

---

### 7. TABLA: `movimiento_detalles`
Detalle de bienes individuales o por lotes involucrados en cada acta de movimiento.

| Columna | Tipo de Dato | Nulo | Restricciones | Valor Defecto | Descripción de Negocio |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | UUID | NO | PK | `gen_random_uuid()` | Identificador del renglón de detalle. |
| `movimiento_id` | UUID | NO | FK -> `movimientos(id)` | | Acta a la que pertenece el detalle. |
| `bien_id` | UUID | NO | FK -> `bienes(id)` | | Activo transferido o prestado. |
| `cantidad` | INT | NO | | `1` | Cantidad de unidades (1 en devolutivos/culturales). |
| `estado_fisico_momento`| VARCHAR(30)| NO | | | Condición física del activo en el instante de entrega. |
| `observacion_individual`| TEXT | SÍ | | | Novedades específicas del bien (ej. estuche deteriorado). |

---

### 8. TABLA: `audit_logs` (Pistas de Auditoría Inmutables)
Caja negra inalterable de auditoría forense para organismos de control.

| Columna | Tipo de Dato | Nulo | Restricciones | Valor Defecto | Descripción de Negocio |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | BIGSERIAL | NO | PK | Auto-incremental | Identificador secuencial de evento de auditoría. |
| `tabla_afectada` | VARCHAR(50) | NO | | | Nombre de la tabla de negocio intervenida. |
| `registro_id` | UUID | NO | | | UUID del registro objeto de la mutación. |
| `accion` | VARCHAR(20) | NO | CHECK (`INSERT`, `UPDATE`, `SOFT_DELETE`) | | Acción realizada en la base de datos. |
| `usuario_id` | UUID | SÍ | FK -> `usuarios(id)` | `NULL` | Usuario que ejecutó la operación (NULL si fue del sistema). |
| `ip_address` | VARCHAR(45) | SÍ | | | Dirección IP v4 o v6 desde donde se realizó la petición. |
| `datos_anteriores`| JSONB | SÍ | | `NULL` | Snapshot completo de la fila antes del cambio (NULL en INSERT). |
| `datos_nuevos` | JSONB | SÍ | | `NULL` | Snapshot completo de la fila resultante después del cambio. |
| `created_at` | TIMESTAMPTZ | NO | | `NOW()` | Marca de tiempo UTC exacta e inalterable. |
