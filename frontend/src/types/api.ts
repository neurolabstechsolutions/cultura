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

export interface Usuario {
  id: string;
  nombreCompleto: string;
  numeroDocumento: string;
  email: string;
  cargo?: string | null;
  dependencia?: string | null;
  telefono?: string | null;
  rol: Rol;
  isActive: boolean;
}

export interface Sede {
  id: string;
  codigo: string;
  nombre: string;
  direccion?: string | null;
  telefono?: string | null;
  responsableNombre?: string | null;
  isActive: boolean;
}

export interface Categoria {
  id: string;
  nombre: string;
  descripcion?: string | null;
  tipoBien: TipoBien;
  vidaUtilMeses: number;
  codigoContable?: string | null;
  isActive: boolean;
}

export interface FichaCultural {
  autor?: string;
  tecnica?: string;
  dimensiones?: string;
  anioCreacion?: string | number;
  estadoConservacion?: string;
  avaluoHistorico?: number;
  tipoPatrimonio?: string;
}

export interface BienArchivo {
  id: string;
  tipoArchivo: string;
  nombreOriginal: string;
  mimeType: string;
  urlStorage: string;
  createdAt: string;
}

export interface Bien {
  id: string;
  placaInventario: string;
  serialFabricante?: string | null;
  nombre: string;
  descripcion?: string | null;
  marca?: string | null;
  modelo?: string | null;
  categoriaId: string;
  categoria: Categoria;
  sedeActualId: string;
  sedeActual: Sede;
  cuentadanteActualId?: string | null;
  cuentadanteActual?: Usuario | null;
  estadoFisico: EstadoFisico;
  estadoOperativo: EstadoOperativo;
  valorAdquisicion: number;
  valorResidual: number;
  fechaAdquisicion: string;
  numeroFacturaContrato?: string | null;
  proveedorNombre?: string | null;
  fichaCultural?: FichaCultural | null;
  cantidadStock: number;
  qrCodeUrl?: string | null;
  archivos?: BienArchivo[];
  createdAt: string;
  updatedAt: string;
}

export interface MovimientoDetalle {
  id: string;
  bienId: string;
  bien: Bien;
  cantidad: number;
  estadoFisicoMomento: EstadoFisico;
  observacionIndividual?: string | null;
}

export interface Movimiento {
  id: string;
  numeroActa: string;
  tipoMovimiento: string;
  sedeOrigen?: Sede | null;
  sedeDestino?: Sede | null;
  usuarioEntrega: Usuario;
  usuarioRecibe?: Usuario | null;
  externoNombre?: string | null;
  externoDocumento?: string | null;
  externoTelefono?: string | null;
  eventoMotivo?: string | null;
  fechaLimiteDevolucion?: string | null;
  fechaDevolucionReal?: string | null;
  observaciones?: string | null;
  actaPdfUrl?: string | null;
  firmadoDigitalmente: boolean;
  hashIntegridad: string;
  createdAt: string;
  detalles?: MovimientoDetalle[];
}

export interface PrestamoSemaforoItem {
  movimientoId: string;
  numeroActa: string;
  eventoMotivo?: string;
  solicitante: string;
  documento: string;
  telefono?: string;
  fechaSalida: string;
  fechaLimite: string;
  horasRestantes: number;
  semaforo: 'VERDE' | 'AMARILLO' | 'ROJO';
  totalBienes: number;
  bienes: {
    placa: string;
    nombre: string;
    serial?: string;
    estadoFisico: string;
  }[];
}

export interface EmpresaSession {
  id: string;
  nit: string;
  razonSocial: string;
  plan: string;
  estado: 'ACTIVO' | 'SUSPENDIDO';
  fechaVencimiento?: string | null;
  avisoMensaje?: string | null;
  avisoTipo?: 'INFO' | 'WARNING' | 'CRITICAL';
}

export interface AuditLog {
  id: string;
  tablaAfectada: string;
  registroId: string;
  accion: 'INSERT' | 'UPDATE' | 'SOFT_DELETE';
  usuarioId?: string | null;
  usuario?: {
    id: string;
    nombreCompleto: string;
    email: string;
    rol: Rol;
  } | null;
  ipAddress?: string | null;
  datosAnteriores?: Record<string, unknown> | null;
  datosNuevos?: Record<string, unknown> | null;
  createdAt: string;
}
