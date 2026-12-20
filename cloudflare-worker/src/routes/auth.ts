import { hashPasswordPbkdf2, signJwt, verifyJwt, verifyPasswordPbkdf2 } from '../lib/crypto';
import { getSql, writeAuditLog } from '../lib/db';
import { getClientIp, isValidMasterKey, jsonError, jsonOk, parseJsonBody } from '../lib/http';
import type { Rol, UsuarioRow, WorkerEnv } from '../types';

const ACCESS_TTL_SECONDS = 30 * 60;
const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;

export async function handleAuthRoutes(
  request: Request,
  env: WorkerEnv,
  pathname: string,
): Promise<Response | null> {
  if (pathname === '/api/v1/auth/login' && request.method === 'POST') {
    const body = await parseJsonBody<{ email?: string; password?: string }>(request);
    const email = typeof body?.email === 'string' ? body.email.toLowerCase().trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!email || !password) {
      return jsonError('Correo y contraseña requeridos.', 400, request, env, 'VALIDATION_ERROR');
    }

    const sql = getSql(env);
    const rows = (await sql`
      SELECT * FROM usuarios
      WHERE LOWER(email) = ${email} AND deleted_at IS NULL
      LIMIT 1
    `) as UsuarioRow[];

    const user = rows[0];
    if (!user || !user.is_active) {
      return jsonError('Credenciales incorrectas o cuenta inactiva.', 401, request, env, 'UNAUTHORIZED');
    }

    if (user.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
      const minutesLeft = Math.ceil(
        (new Date(user.locked_until).getTime() - Date.now()) / (1000 * 60),
      );
      return jsonError(
        `Cuenta bloqueada temporalmente por seguridad. Intente de nuevo en ${minutesLeft} minuto(s).`,
        423,
        request,
        env,
        'LOCKED',
      );
    }

    const valid = await verifyPasswordPbkdf2(password, user.password_hash);
    if (!valid) {
      const attempts = Number(user.failed_login_attempts ?? 0) + 1;
      const lockedUntil = attempts >= 5 ? new Date(Date.now() + 30 * 60 * 1000).toISOString() : null;
      await sql`
        UPDATE usuarios
        SET failed_login_attempts = ${attempts}, locked_until = ${lockedUntil}::timestamptz
        WHERE id = ${user.id}::uuid
      `;
      if (attempts >= 5) {
        return jsonError(
          'Cuenta bloqueada por 30 minutos tras 5 intentos fallidos.',
          423,
          request,
          env,
          'LOCKED',
        );
      }
      return jsonError(
        `Contraseña incorrecta. Le quedan ${5 - attempts} intento(s) antes del bloqueo.`,
        401,
        request,
        env,
        'UNAUTHORIZED',
      );
    }

    if (user.failed_login_attempts > 0 || user.locked_until) {
      await sql`
        UPDATE usuarios
        SET failed_login_attempts = 0, locked_until = NULL
        WHERE id = ${user.id}::uuid
      `;
    }

    if (!env.AUTH_SECRET) {
      return jsonError('Secret AUTH_SECRET no configurado.', 500, request, env, 'CONFIG_ERROR');
    }

    const [accessToken, refreshToken] = await Promise.all([
      signJwt(
        {
          sub: user.id,
          email: user.email,
          rol: user.rol,
          nombreCompleto: user.nombre_completo,
          type: 'access',
        },
        env.AUTH_SECRET,
        ACCESS_TTL_SECONDS,
      ),
      signJwt(
        {
          sub: user.id,
          email: user.email,
          rol: user.rol,
          nombreCompleto: user.nombre_completo,
          type: 'refresh',
        },
        env.AUTH_SECRET,
        REFRESH_TTL_SECONDS,
      ),
    ]);

    return jsonOk(
      {
        message: 'Inicio de sesión exitoso.',
        usuario: {
          id: user.id,
          numeroDocumento: user.numero_documento,
          nombreCompleto: user.nombre_completo,
          email: user.email,
          cargo: user.cargo,
          dependencia: user.dependencia,
          rol: user.rol,
          isActive: user.is_active,
        },
        tokens: {
          accessToken,
          refreshToken,
          tokenType: 'Bearer',
          expiresIn: '30m',
        },
      },
      200,
      request,
      env,
    );
  }

  if (pathname === '/api/v1/auth/refresh' && request.method === 'POST') {
    const body = await parseJsonBody<{ refreshToken?: string }>(request);
    const token = typeof body?.refreshToken === 'string' ? body.refreshToken.trim() : '';
    if (!token || !env.AUTH_SECRET) {
      return jsonError('Refresh token requerido.', 401, request, env, 'UNAUTHORIZED');
    }
    const payload = await verifyJwt(token, env.AUTH_SECRET);
    if (!payload || payload.type !== 'refresh') {
      return jsonError('Refresh token inválido o expirado.', 401, request, env, 'UNAUTHORIZED');
    }

    const [accessToken, refreshToken] = await Promise.all([
      signJwt(
        {
          sub: payload.sub,
          email: payload.email,
          rol: payload.rol,
          nombreCompleto: payload.nombreCompleto,
          type: 'access',
        },
        env.AUTH_SECRET,
        ACCESS_TTL_SECONDS,
      ),
      signJwt(
        {
          sub: payload.sub,
          email: payload.email,
          rol: payload.rol,
          nombreCompleto: payload.nombreCompleto,
          type: 'refresh',
        },
        env.AUTH_SECRET,
        REFRESH_TTL_SECONDS,
      ),
    ]);

    return jsonOk(
      {
        accessToken,
        refreshToken,
        tokenType: 'Bearer',
        expiresIn: '30m',
      },
      200,
      request,
      env,
    );
  }

  if (pathname === '/api/v1/admin/bootstrap' && request.method === 'POST') {
    if (!(await isValidMasterKey(request, env))) {
      return jsonError('X-Master-Key inválida o ausente.', 403, request, env, 'FORBIDDEN');
    }
    const body = await parseJsonBody<{
      numeroDocumento?: string;
      nombreCompleto?: string;
      email?: string;
      password?: string;
      cargo?: string;
      dependencia?: string;
      rol?: Rol;
    }>(request);

    const numeroDocumento = typeof body?.numeroDocumento === 'string' ? body.numeroDocumento.trim() : '';
    const nombreCompleto = typeof body?.nombreCompleto === 'string' ? body.nombreCompleto.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.toLowerCase().trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const rol: Rol = body?.rol ?? 'SUPER_ADMIN';

    if (!numeroDocumento || !nombreCompleto || !email || password.length < 8) {
      return jsonError(
        'Se requiere numeroDocumento, nombreCompleto, email y password (mínimo 8 caracteres).',
        400,
        request,
        env,
        'VALIDATION_ERROR',
      );
    }

    const passwordHash = await hashPasswordPbkdf2(password);
    const sql = getSql(env);
    const inserted = (await sql`
      INSERT INTO usuarios (
        numero_documento, nombre_completo, email, password_hash, cargo, dependencia, rol
      ) VALUES (
        ${numeroDocumento},
        ${nombreCompleto},
        ${email},
        ${passwordHash},
        ${body?.cargo ?? 'Administrador TIC'},
        ${body?.dependencia ?? 'Tecnología y Control Patrimonial'},
        ${rol}
      )
      ON CONFLICT (email) DO UPDATE SET
        password_hash = EXCLUDED.password_hash,
        nombre_completo = EXCLUDED.nombre_completo,
        rol = EXCLUDED.rol,
        is_active = TRUE,
        deleted_at = NULL,
        failed_login_attempts = 0,
        locked_until = NULL
      RETURNING id, numero_documento, nombre_completo, email, cargo, dependencia, rol, is_active
    `) as Array<Record<string, unknown>>;

    const created = inserted[0];
    if (created && typeof created.id === 'string') {
      await writeAuditLog(sql, {
        tablaAfectada: 'usuarios',
        registroId: created.id,
        accion: 'INSERT',
        usuarioId: created.id,
        ipAddress: getClientIp(request),
        datosAnteriores: null,
        datosNuevos: { email, rol, bootstrap: true },
      });
    }

    return jsonOk({ message: 'Usuario bootstrap configurado en Neon.', usuario: created }, 201, request, env);
  }

  return null;
}
