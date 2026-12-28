import { timingSafeEqualStrings, verifyJwt } from './crypto';
import { getSql } from './db';
import type { AuthContext, Rol, WorkerEnv } from '../types';

const ALLOWED_METHODS = 'GET, POST, PUT, PATCH, DELETE, OPTIONS';
const ALLOWED_HEADERS = 'Content-Type, Authorization, X-Master-Key';
const DEFAULT_SAAS_ORIGINS = [
  'https://cultura.neurolabsolutions.org',
  'https://cultura-inventario-web.pages.dev',
  'https://admin.neurolabsolutions.org',
  'https://neurolabs-saas-admin.pages.dev',
  'http://localhost:3000',
];

export function buildCorsHeaders(request: Request, env: WorkerEnv): Record<string, string> {
  const origin = request.headers.get('Origin') ?? '';
  const configured = Array.from(
    new Set([
      ...DEFAULT_SAAS_ORIGINS,
      ...(env.CORS_ORIGIN ?? '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    ]),
  );

  let allowOrigin = '*';
  if (configured.length > 0 && origin) {
    if (configured.includes(origin) || configured.includes('*')) {
      allowOrigin = origin;
    } else {
      allowOrigin = configured[0] ?? '*';
    }
  } else if (origin) {
    allowOrigin = origin;
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': ALLOWED_METHODS,
    'Access-Control-Allow-Headers': ALLOWED_HEADERS,
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

export function jsonOk(
  data: unknown,
  status: number,
  request: Request,
  env: WorkerEnv,
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...buildCorsHeaders(request, env),
    },
  });
}

export function jsonError(
  message: string,
  status: number,
  request: Request,
  env: WorkerEnv,
  code = 'REQUEST_ERROR',
): Response {
  return new Response(
    JSON.stringify({
      statusCode: status,
      error: code,
      message,
      timestamp: new Date().toISOString(),
    }),
    {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...buildCorsHeaders(request, env),
      },
    },
  );
}

export function getClientIp(request: Request): string {
  return (
    request.headers.get('CF-Connecting-IP') ??
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ??
    '0.0.0.0'
  );
}

export async function isValidMasterKey(request: Request, env: WorkerEnv): Promise<boolean> {
  const provided = request.headers.get('X-Master-Key') ?? '';
  const configured = env.MASTER_ADMIN_KEY ?? '';
  if (!provided || !configured) return false;
  return timingSafeEqualStrings(provided, configured);
}

export async function authenticateRequest(
  request: Request,
  env: WorkerEnv,
  allowedRoles?: Rol[],
): Promise<{ auth: AuthContext | null; errorResponse: Response | null }> {
  if (await isValidMasterKey(request, env)) {
    return {
      auth: {
        userId: '00000000-0000-0000-0000-000000000000',
        email: 'master-admin@neurolabs.local',
        rol: 'SUPER_ADMIN',
        nombreCompleto: 'Administrador Maestro',
        empresaId: null,
        isMasterKey: true,
      },
      errorResponse: null,
    };
  }

  const header = request.headers.get('Authorization') ?? '';
  if (!header.startsWith('Bearer ')) {
    return {
      auth: null,
      errorResponse: jsonError('Token de autenticación requerido.', 401, request, env, 'UNAUTHORIZED'),
    };
  }

  const token = header.slice(7).trim();
  if (!env.AUTH_SECRET) {
    return {
      auth: null,
      errorResponse: jsonError('Secret AUTH_SECRET no configurado.', 500, request, env, 'CONFIG_ERROR'),
    };
  }

  const payload = await verifyJwt(token, env.AUTH_SECRET);
  if (!payload || payload.type !== 'access') {
    return {
      auth: null,
      errorResponse: jsonError('Token de autenticación inválido o expirado.', 401, request, env, 'UNAUTHORIZED'),
    };
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(payload.rol)) {
    return {
      auth: null,
      errorResponse: jsonError('No tiene permisos suficientes para esta operación.', 403, request, env, 'FORBIDDEN'),
    };
  }

  // Validación en tiempo real de estado de usuario y licencia/token_version de la entidad en Neon
  const sql = getSql(env);
  const userRows = (await sql`
    SELECT u.is_active, u.deleted_at, u.empresa_id,
           e.estado AS emp_estado, e.fecha_vencimiento AS emp_vencimiento, e.token_version AS emp_token_version
    FROM usuarios u
    LEFT JOIN empresas e ON e.id = u.empresa_id
    WHERE u.id = ${payload.sub}::uuid
    LIMIT 1
  `) as Array<{
    is_active: boolean;
    deleted_at: string | null;
    empresa_id: string | null;
    emp_estado: string | null;
    emp_vencimiento: string | null;
    emp_token_version: number | null;
  }>;

  const current = userRows[0];
  if (!current || !current.is_active || current.deleted_at) {
    return {
      auth: null,
      errorResponse: jsonError('Sesión revocada o usuario inactivo.', 401, request, env, 'UNAUTHORIZED'),
    };
  }

  if (current.empresa_id) {
    if (current.emp_estado !== 'ACTIVO') {
      return {
        auth: null,
        errorResponse: jsonError('Entidad suspendida por administración central.', 403, request, env, 'TENANT_SUSPENDED'),
      };
    }
    if (current.emp_vencimiento && new Date(current.emp_vencimiento).getTime() < Date.now()) {
      return {
        auth: null,
        errorResponse: jsonError('La licencia de la entidad ha expirado.', 403, request, env, 'LICENSE_EXPIRED'),
      };
    }
    if (Number(current.emp_token_version ?? 1) !== Number(payload.tokenVersion ?? 1)) {
      return {
        auth: null,
        errorResponse: jsonError('Sesión revocada por actualización administrativa. Inicie sesión nuevamente.', 401, request, env, 'TOKEN_REVOKED'),
      };
    }
  }

  return {
    auth: {
      userId: payload.sub,
      email: payload.email,
      rol: payload.rol,
      nombreCompleto: payload.nombreCompleto,
      empresaId: current.empresa_id ?? payload.empresaId ?? null,
      isMasterKey: false,
    },
    errorResponse: null,
  };
}

export interface UploadedFileLike {
  name: string;
  type: string;
  size: number;
  arrayBuffer(): Promise<ArrayBuffer>;
  text(): Promise<string>;
}

export function extractFormFile(formData: FormData, fieldName: string): UploadedFileLike | null {
  const value: unknown = formData.get(fieldName);
  if (!value || typeof value !== 'object') return null;
  const candidate = value as Partial<UploadedFileLike>;
  if (typeof candidate.arrayBuffer !== 'function' || typeof candidate.text !== 'function') {
    return null;
  }
  return {
    name: typeof candidate.name === 'string' ? candidate.name : 'archivo.bin',
    type: typeof candidate.type === 'string' ? candidate.type : 'application/octet-stream',
    size: typeof candidate.size === 'number' ? candidate.size : 0,
    arrayBuffer: () => candidate.arrayBuffer!(),
    text: () => candidate.text!(),
  };
}

export async function parseJsonBody<T extends Record<string, unknown>>(
  request: Request,
): Promise<T | null> {
  try {
    const raw: unknown = await request.json();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return null;
    }
    return raw as T;
  } catch {
    return null;
  }
}
