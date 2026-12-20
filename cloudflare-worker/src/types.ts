export type Rol = 'SUPER_ADMIN' | 'ALMACENISTA' | 'CUENTADANTE' | 'AUDITOR';
export type TipoBien = 'DEVOLUTIVO' | 'CONSUMO' | 'CULTURAL';
export type EstadoFisico = 'EXCELENTE' | 'BUENO' | 'REGULAR' | 'MALO' | 'INSERVIBLE';
export type EstadoOperativo =
  | 'DISPONIBLE'
  | 'ASIGNADO'
  | 'EN_PRESTAMO'
  | 'EN_MANTENIMIENTO'
  | 'EN_PROCESO_BAJA'
  | 'DADO_DE_BAJA'
  | 'PERDIDO_HURTADO';
export type TipoMovimiento =
  | 'INGRESO'
  | 'ASIGNACION'
  | 'TRASLADO'
  | 'PRESTAMO'
  | 'DEVOLUCION_PRESTAMO'
  | 'BAJA';
export type AccionAudit = 'INSERT' | 'UPDATE' | 'SOFT_DELETE';

export interface WorkerEnv {
  APP_NAME?: string;
  ENVIRONMENT?: string;
  CORS_ORIGIN?: string;
  DATABASE_URL: string;
  AUTH_SECRET: string;
  MASTER_ADMIN_KEY: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  rol: Rol;
  nombreCompleto: string;
  type: 'access' | 'refresh';
  iat: number;
  exp: number;
}

export interface AuthContext {
  userId: string;
  email: string;
  rol: Rol;
  nombreCompleto: string;
  isMasterKey: boolean;
}

export type JsonRecord = Record<string, unknown>;

export interface UsuarioRow {
  id: string;
  numero_documento: string;
  nombre_completo: string;
  email: string;
  password_hash: string;
  telefono: string | null;
  cargo: string | null;
  dependencia: string | null;
  rol: Rol;
  is_active: boolean;
  failed_login_attempts: number;
  locked_until: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface SedeRow {
  id: string;
  nombre: string;
  codigo: string;
  direccion: string | null;
  telefono: string | null;
  responsable_nombre: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CategoriaRow {
  id: string;
  nombre: string;
  descripcion: string | null;
  tipo_bien: TipoBien;
  vida_util_meses: number;
  codigo_contable: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface BienRow {
  id: string;
  placa_inventario: string;
  serial_fabricante: string | null;
  nombre: string;
  descripcion: string | null;
  marca: string | null;
  modelo: string | null;
  categoria_id: string;
  sede_actual_id: string;
  cuentadante_actual_id: string | null;
  estado_fisico: EstadoFisico;
  estado_operativo: EstadoOperativo;
  valor_adquisicion: string;
  valor_residual: string;
  fecha_adquisicion: string;
  numero_factura_contrato: string | null;
  proveedor_nombre: string | null;
  ficha_cultural: JsonRecord | null;
  cantidad_stock: number;
  qr_code_url: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}
