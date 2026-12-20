-- ============================================================================
-- SISTEMA DE GESTIÓN DE INVENTARIO PÚBLICO Y PATRIMONIO CULTURAL
-- SECRETARÍA DE CULTURA - NEUROLABS TECH SOLUTIONS
-- SCRIPT DDL IDEMPOTENTE PARA NEON POSTGRESQL (24/7)
-- ============================================================================
-- Instrucciones:
--   1. Copia todo el contenido de este archivo.
--   2. Pégalo en Neon SQL Editor (https://console.neon.tech) sobre tu base de datos.
--   3. Ejecuta con "Run". Es 100% idempotente (puede ejecutarse varias veces).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Función para actualización automática de updated_at
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 1. TABLA: SEDES Y CASAS DE CULTURA
-- ============================================================================
CREATE TABLE IF NOT EXISTS sedes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre VARCHAR(150) NOT NULL,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    direccion TEXT,
    telefono VARCHAR(50),
    responsable_nombre VARCHAR(150),
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    deleted_at TIMESTAMPTZ NULL
);

ALTER TABLE sedes ADD COLUMN IF NOT EXISTS direccion TEXT;
ALTER TABLE sedes ADD COLUMN IF NOT EXISTS telefono VARCHAR(50);
ALTER TABLE sedes ADD COLUMN IF NOT EXISTS responsable_nombre VARCHAR(150);
ALTER TABLE sedes ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE NOT NULL;
ALTER TABLE sedes ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL;
ALTER TABLE sedes ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL;
ALTER TABLE sedes ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ NULL;

DROP TRIGGER IF EXISTS set_timestamp_sedes ON sedes;
CREATE TRIGGER set_timestamp_sedes
BEFORE UPDATE ON sedes
FOR EACH ROW
EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX IF NOT EXISTS idx_sedes_codigo ON sedes(codigo);
CREATE INDEX IF NOT EXISTS idx_sedes_active ON sedes(is_active) WHERE deleted_at IS NULL;

-- ============================================================================
-- 2. TABLA: USUARIOS Y ROLES (RBAC)
-- ============================================================================
CREATE TABLE IF NOT EXISTS usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    numero_documento VARCHAR(30) UNIQUE NOT NULL,
    nombre_completo VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    telefono VARCHAR(50),
    cargo VARCHAR(100),
    dependencia VARCHAR(100),
    rol VARCHAR(30) NOT NULL CHECK (rol IN ('SUPER_ADMIN', 'ALMACENISTA', 'CUENTADANTE', 'AUDITOR')),
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    failed_login_attempts INT DEFAULT 0 NOT NULL,
    locked_until TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    deleted_at TIMESTAMPTZ NULL
);

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS telefono VARCHAR(50);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS cargo VARCHAR(100);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS dependencia VARCHAR(100);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE NOT NULL;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS failed_login_attempts INT DEFAULT 0 NOT NULL;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ NULL;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ NULL;

DROP TRIGGER IF EXISTS set_timestamp_usuarios ON usuarios;
CREATE TRIGGER set_timestamp_usuarios
BEFORE UPDATE ON usuarios
FOR EACH ROW
EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);
CREATE INDEX IF NOT EXISTS idx_usuarios_documento ON usuarios(numero_documento);
CREATE INDEX IF NOT EXISTS idx_usuarios_rol ON usuarios(rol) WHERE deleted_at IS NULL;

-- ============================================================================
-- 3. TABLA: CATEGORÍAS DE BIENES (CLASIFICACIÓN TRIPARTITA)
-- ============================================================================
CREATE TABLE IF NOT EXISTS categorias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    tipo_bien VARCHAR(30) NOT NULL CHECK (tipo_bien IN ('DEVOLUTIVO', 'CONSUMO', 'CULTURAL')),
    vida_util_meses INT DEFAULT 0 NOT NULL,
    codigo_contable VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE categorias ADD COLUMN IF NOT EXISTS descripcion TEXT;
ALTER TABLE categorias ADD COLUMN IF NOT EXISTS vida_util_meses INT DEFAULT 0 NOT NULL;
ALTER TABLE categorias ADD COLUMN IF NOT EXISTS codigo_contable VARCHAR(50);
ALTER TABLE categorias ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE NOT NULL;
ALTER TABLE categorias ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL;
ALTER TABLE categorias ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL;

DROP TRIGGER IF EXISTS set_timestamp_categorias ON categorias;
CREATE TRIGGER set_timestamp_categorias
BEFORE UPDATE ON categorias
FOR EACH ROW
EXECUTE FUNCTION trigger_set_timestamp();

CREATE UNIQUE INDEX IF NOT EXISTS idx_categorias_nombre_unique ON categorias(nombre);
CREATE INDEX IF NOT EXISTS idx_categorias_tipo ON categorias(tipo_bien);

-- ============================================================================
-- 4. TABLA: BIENES (HOJA DE VIDA MAESTRA DE ACTIVOS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS bienes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    placa_inventario VARCHAR(50) UNIQUE NOT NULL,
    serial_fabricante VARCHAR(100),
    nombre VARCHAR(200) NOT NULL,
    descripcion TEXT,
    marca VARCHAR(100),
    modelo VARCHAR(100),
    categoria_id UUID NOT NULL REFERENCES categorias(id),
    sede_actual_id UUID NOT NULL REFERENCES sedes(id),
    cuentadante_actual_id UUID REFERENCES usuarios(id),
    estado_fisico VARCHAR(30) NOT NULL CHECK (estado_fisico IN ('EXCELENTE', 'BUENO', 'REGULAR', 'MALO', 'INSERVIBLE')),
    estado_operativo VARCHAR(30) NOT NULL CHECK (estado_operativo IN ('DISPONIBLE', 'ASIGNADO', 'EN_PRESTAMO', 'EN_MANTENIMIENTO', 'EN_PROCESO_BAJA', 'DADO_DE_BAJA', 'PERDIDO_HURTADO')),
    valor_adquisicion NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    valor_residual NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    fecha_adquisicion DATE NOT NULL,
    numero_factura_contrato VARCHAR(100),
    proveedor_nombre VARCHAR(150),
    ficha_cultural JSONB NULL,
    cantidad_stock INT NOT NULL DEFAULT 1,
    qr_code_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    deleted_at TIMESTAMPTZ NULL
);

ALTER TABLE bienes ADD COLUMN IF NOT EXISTS serial_fabricante VARCHAR(100);
ALTER TABLE bienes ADD COLUMN IF NOT EXISTS descripcion TEXT;
ALTER TABLE bienes ADD COLUMN IF NOT EXISTS marca VARCHAR(100);
ALTER TABLE bienes ADD COLUMN IF NOT EXISTS modelo VARCHAR(100);
ALTER TABLE bienes ADD COLUMN IF NOT EXISTS cuentadante_actual_id UUID REFERENCES usuarios(id);
ALTER TABLE bienes ADD COLUMN IF NOT EXISTS valor_residual NUMERIC(15, 2) NOT NULL DEFAULT 0.00;
ALTER TABLE bienes ADD COLUMN IF NOT EXISTS numero_factura_contrato VARCHAR(100);
ALTER TABLE bienes ADD COLUMN IF NOT EXISTS proveedor_nombre VARCHAR(150);
ALTER TABLE bienes ADD COLUMN IF NOT EXISTS ficha_cultural JSONB NULL;
ALTER TABLE bienes ADD COLUMN IF NOT EXISTS cantidad_stock INT NOT NULL DEFAULT 1;
ALTER TABLE bienes ADD COLUMN IF NOT EXISTS qr_code_url TEXT;
ALTER TABLE bienes ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL;
ALTER TABLE bienes ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL;
ALTER TABLE bienes ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ NULL;

DROP TRIGGER IF EXISTS set_timestamp_bienes ON bienes;
CREATE TRIGGER set_timestamp_bienes
BEFORE UPDATE ON bienes
FOR EACH ROW
EXECUTE FUNCTION trigger_set_timestamp();

CREATE INDEX IF NOT EXISTS idx_bienes_placa ON bienes(placa_inventario);
CREATE INDEX IF NOT EXISTS idx_bienes_serial ON bienes(serial_fabricante);
CREATE INDEX IF NOT EXISTS idx_bienes_cuentadante ON bienes(cuentadante_actual_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_bienes_sede ON bienes(sede_actual_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_bienes_estado_operativo ON bienes(estado_operativo) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_bienes_categoria ON bienes(categoria_id);
CREATE INDEX IF NOT EXISTS idx_bienes_ficha_cultural_gin ON bienes USING GIN (ficha_cultural);

-- ============================================================================
-- 5. TABLA: EVIDENCIAS DIGITALES Y DOCUMENTOS (ALMACENADOS EN NEON)
-- ============================================================================
CREATE TABLE IF NOT EXISTS bien_archivos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bien_id UUID NOT NULL REFERENCES bienes(id) ON DELETE RESTRICT,
    tipo_archivo VARCHAR(30) NOT NULL CHECK (tipo_archivo IN ('FOTO', 'FACTURA', 'MANUAL', 'CONCEPTO_TECNICO', 'OTRO')),
    nombre_original VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    tamanio_bytes BIGINT NOT NULL,
    url_storage TEXT NOT NULL,
    contenido_base64 TEXT NULL,
    subido_por UUID NOT NULL REFERENCES usuarios(id),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE bien_archivos ADD COLUMN IF NOT EXISTS contenido_base64 TEXT NULL;
ALTER TABLE bien_archivos ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL;

CREATE INDEX IF NOT EXISTS idx_bien_archivos_bien ON bien_archivos(bien_id);

-- ============================================================================
-- 6. TABLA: MOVIMIENTOS Y ACTAS OFICIALES (KARDEX)
-- ============================================================================
CREATE TABLE IF NOT EXISTS movimientos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    numero_acta VARCHAR(50) UNIQUE NOT NULL,
    tipo_movimiento VARCHAR(30) NOT NULL CHECK (tipo_movimiento IN ('INGRESO', 'ASIGNACION', 'TRASLADO', 'PRESTAMO', 'DEVOLUCION_PRESTAMO', 'BAJA')),
    sede_origen_id UUID REFERENCES sedes(id),
    sede_destino_id UUID REFERENCES sedes(id),
    usuario_entrega_id UUID NOT NULL REFERENCES usuarios(id),
    usuario_recibe_id UUID REFERENCES usuarios(id),
    externo_nombre VARCHAR(150),
    externo_documento VARCHAR(50),
    externo_telefono VARCHAR(50),
    evento_motivo TEXT,
    fecha_limite_devolucion TIMESTAMPTZ,
    fecha_devolucion_real TIMESTAMPTZ,
    observaciones TEXT,
    acta_pdf_url TEXT,
    firmado_digitalmente BOOLEAN DEFAULT FALSE NOT NULL,
    hash_integridad VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE movimientos ADD COLUMN IF NOT EXISTS sede_origen_id UUID REFERENCES sedes(id);
ALTER TABLE movimientos ADD COLUMN IF NOT EXISTS sede_destino_id UUID REFERENCES sedes(id);
ALTER TABLE movimientos ADD COLUMN IF NOT EXISTS usuario_recibe_id UUID REFERENCES usuarios(id);
ALTER TABLE movimientos ADD COLUMN IF NOT EXISTS externo_nombre VARCHAR(150);
ALTER TABLE movimientos ADD COLUMN IF NOT EXISTS externo_documento VARCHAR(50);
ALTER TABLE movimientos ADD COLUMN IF NOT EXISTS externo_telefono VARCHAR(50);
ALTER TABLE movimientos ADD COLUMN IF NOT EXISTS evento_motivo TEXT;
ALTER TABLE movimientos ADD COLUMN IF NOT EXISTS fecha_limite_devolucion TIMESTAMPTZ;
ALTER TABLE movimientos ADD COLUMN IF NOT EXISTS fecha_devolucion_real TIMESTAMPTZ;
ALTER TABLE movimientos ADD COLUMN IF NOT EXISTS observaciones TEXT;
ALTER TABLE movimientos ADD COLUMN IF NOT EXISTS acta_pdf_url TEXT;
ALTER TABLE movimientos ADD COLUMN IF NOT EXISTS firmado_digitalmente BOOLEAN DEFAULT FALSE NOT NULL;
ALTER TABLE movimientos ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL;

CREATE INDEX IF NOT EXISTS idx_movimientos_numero_acta ON movimientos(numero_acta);
CREATE INDEX IF NOT EXISTS idx_movimientos_tipo ON movimientos(tipo_movimiento);
CREATE INDEX IF NOT EXISTS idx_movimientos_fechas ON movimientos(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_movimientos_prestamo_vence
  ON movimientos(fecha_limite_devolucion)
  WHERE tipo_movimiento = 'PRESTAMO' AND fecha_devolucion_real IS NULL;

-- ============================================================================
-- 7. TABLA: DETALLE DE BIENES POR MOVIMIENTO
-- ============================================================================
CREATE TABLE IF NOT EXISTS movimiento_detalles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    movimiento_id UUID NOT NULL REFERENCES movimientos(id) ON DELETE RESTRICT,
    bien_id UUID NOT NULL REFERENCES bienes(id) ON DELETE RESTRICT,
    cantidad INT NOT NULL DEFAULT 1,
    estado_fisico_momento VARCHAR(30) NOT NULL,
    observacion_individual TEXT
);

ALTER TABLE movimiento_detalles ADD COLUMN IF NOT EXISTS cantidad INT NOT NULL DEFAULT 1;
ALTER TABLE movimiento_detalles ADD COLUMN IF NOT EXISTS observacion_individual TEXT;

CREATE INDEX IF NOT EXISTS idx_movimiento_detalles_movimiento ON movimiento_detalles(movimiento_id);
CREATE INDEX IF NOT EXISTS idx_movimiento_detalles_bien ON movimiento_detalles(bien_id);

-- ============================================================================
-- 8. TABLA: PISTAS DE AUDITORÍA INMUTABLE (CAJA NEGRA)
-- ============================================================================
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    tabla_afectada VARCHAR(50) NOT NULL,
    registro_id UUID NOT NULL,
    accion VARCHAR(20) NOT NULL CHECK (accion IN ('INSERT', 'UPDATE', 'SOFT_DELETE')),
    usuario_id UUID REFERENCES usuarios(id),
    ip_address VARCHAR(45),
    datos_anteriores JSONB,
    datos_nuevos JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS usuario_id UUID REFERENCES usuarios(id);
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS ip_address VARCHAR(45);
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS datos_anteriores JSONB;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS datos_nuevos JSONB;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL;

CREATE INDEX IF NOT EXISTS idx_audit_tabla_registro ON audit_logs(tabla_afectada, registro_id);
CREATE INDEX IF NOT EXISTS idx_audit_usuario ON audit_logs(usuario_id);
CREATE INDEX IF NOT EXISTS idx_audit_fecha ON audit_logs(created_at DESC);

-- ============================================================================
-- 9. DATOS SEMILLA IDEMPOTENTES (CATÁLOGO Y SEDES BASE)
-- ============================================================================
INSERT INTO categorias (nombre, descripcion, tipo_bien, vida_util_meses, codigo_contable)
VALUES
('Instrumentos Musicales de Cuerda', 'Guitarras, violines, violonchelos, tiples y bandolas', 'DEVOLUTIVO', 120, '167001'),
('Instrumentos Musicales de Viento', 'Trompetas, saxofones, clarinetes, flautas y tubas', 'DEVOLUTIVO', 120, '167002'),
('Instrumentos Musicales de Percusión', 'Baterías, timbales, congas, bombos y tambores', 'DEVOLUTIVO', 120, '167003'),
('Equipos de Audio, Sonido y Grabación', 'Consolas digitales, bafles, micrófonos e interfaces', 'DEVOLUTIVO', 60, '167004'),
('Equipos de Iluminación y Teatro', 'Focos pares, consolas DMX, cabezas móviles y reflectores', 'DEVOLUTIVO', 60, '167005'),
('Mobiliario y Enseres de Salas Culturales', 'Atriles, sillas apilables para auditorios y mesas', 'DEVOLUTIVO', 120, '166501'),
('Insumos de Talleres Artísticos', 'Pinturas acrílicas, óleos, lienzos y arcilla para modelar', 'CONSUMO', 0, '190501'),
('Accesorios y Repuestos de Instrumentos', 'Cuerdas, lengüetas, baquetas y cables de audio', 'CONSUMO', 0, '190502'),
('Patrimonio Artístico - Pintura y Grabado', 'Óleos, acuarelas, murales y serigrafías históricas', 'CULTURAL', 0, '168001'),
('Patrimonio Artístico - Escultura y Talla', 'Esculturas en bronce, madera, piedra y cerámica tradicional', 'CULTURAL', 0, '168002'),
('Patrimonio Etnográfico y Vestuario Tradicional', 'Trajes típicos tradicionales de danzas y trajes de gala', 'CULTURAL', 0, '168003')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO sedes (nombre, codigo, direccion, responsable_nombre)
VALUES
('Sede Central - Despacho de Cultura', 'SEDE-CENTRAL', 'Calle 20 # 14-10 Palacio de las Artes', 'Secretario(a) de Despacho'),
('Casa de la Cultura Norte', 'SEDE-CCNORTE', 'Carrera 8 # 32-15 Barrio El Recreo', 'Coordinador Casa Norte'),
('Teatro Municipal', 'SEDE-TEATRO', 'Plaza Mayor Bolivariana', 'Director del Teatro Municipal'),
('Biblioteca Pública Central', 'SEDE-BIBLIO', 'Avenida Los Estudiantes # 12-40', 'Coordinador Red de Bibliotecas'),
('Bodega Central de Almacén', 'SEDE-BODEGA', 'Zona Industrial Manzana B Lote 4', 'Almacenista General')
ON CONFLICT (codigo) DO NOTHING;
