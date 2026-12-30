import { hashPasswordPbkdf2, signJwt, verifyJwt, verifyPasswordPbkdf2 } from '../lib/crypto';
import { getSql, writeAuditLog } from '../lib/db';
import { getClientIp, isValidMasterKey, jsonError, jsonOk, parseJsonBody } from '../lib/http';
import type { EmpresaRow, Rol, UsuarioRow, WorkerEnv } from '../types';

const ACCESS_TTL_SECONDS = 30 * 60;
const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;

export async function handleAuthRoutes(
  request: Request,
  env: WorkerEnv,
  pathname: string,
): Promise<Response | null> {
  // Login estándar (/api/v1/auth/login o /auth/login)
  if ((pathname === '/api/v1/auth/login' || pathname === '/auth/login') && request.method === 'POST') {
    const body = await parseJsonBody<{ email?: string; username?: string; nit?: string; password?: string }>(request);
    const identifier =
      typeof body?.email === 'string' && body.email.trim()
        ? body.email.toLowerCase().trim()
        : typeof body?.username === 'string'
          ? body.username.toLowerCase().trim()
          : '';
    const nit = typeof body?.nit === 'string' ? body.nit.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!identifier || !password) {
      return jsonError('Usuario/correo y contraseña requeridos.', 400, request, env, 'VALIDATION_ERROR');
    }

    const sql = getSql(env);
    const rows = nit
      ? ((await sql`
          SELECT u.*
          FROM usuarios u
          JOIN empresas e ON e.id = u.empresa_id
          WHERE LOWER(e.nit) = LOWER(${nit})
            AND (LOWER(u.email) = ${identifier} OR LOWER(COALESCE(u.username, '')) = ${identifier})
            AND u.deleted_at IS NULL
          LIMIT 1
        `) as UsuarioRow[])
      : ((await sql`
          SELECT * FROM usuarios
          WHERE (LOWER(email) = ${identifier} OR LOWER(COALESCE(username, '')) = ${identifier})
            AND deleted_at IS NULL
        `) as UsuarioRow[]);

    let user: UsuarioRow | undefined;
    let passwordAlreadyVerified = false;
    if (rows.length === 1) {
      user = rows[0];
    } else if (rows.length > 1) {
      const matched: UsuarioRow[] = [];
      for (const candidate of rows) {
        if (!candidate.is_active) continue;
        if (candidate.locked_until && new Date(candidate.locked_until).getTime() > Date.now()) continue;
        if (await verifyPasswordPbkdf2(password, candidate.password_hash)) {
          matched.push(candidate);
        }
      }
      if (matched.length === 0) {
        return jsonError('Credenciales incorrectas o cuenta inactiva.', 401, request, env, 'UNAUTHORIZED');
      }
      if (matched.length > 1) {
        return jsonError(
          'Existen múltiples entidades con ese usuario. Ingrese su correo institucional completo.',
          409,
          request,
          env,
          'AMBIGUOUS_USER',
        );
      }
      user = matched[0];
      passwordAlreadyVerified = true;
    }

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

    const valid = passwordAlreadyVerified || (await verifyPasswordPbkdf2(password, user.password_hash));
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

    // Verificar licencia y estado de entidad si el usuario pertenece a un tenant
    let empresa: EmpresaRow | null = null;
    if (user.empresa_id) {
      const empRows = (await sql`
        SELECT * FROM empresas WHERE id = ${user.empresa_id}::uuid LIMIT 1
      `) as EmpresaRow[];
      empresa = empRows[0] ?? null;

      if (!empresa) {
        return jsonError('Entidad no encontrada en el sistema central.', 403, request, env, 'TENANT_NOT_FOUND');
      }
      if (empresa.estado !== 'ACTIVO') {
        return jsonError(
          'Esta entidad se encuentra suspendida por administración central.',
          403,
          request,
          env,
          'TENANT_SUSPENDED',
        );
      }
      if (empresa.fecha_vencimiento && new Date(empresa.fecha_vencimiento).getTime() < Date.now()) {
        return jsonError(
          'La licencia de esta entidad ha vencido. Contacte a NeuroLabs.',
          403,
          request,
          env,
          'LICENSE_EXPIRED',
        );
      }

      const appVersion = request.headers.get('X-App-Version') ?? 'web-pages-2026';
      await sql`
        UPDATE empresas
        SET ultimo_acceso_en = NOW(), ultima_version_app = ${appVersion}
        WHERE id = ${empresa.id}::uuid
      `;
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

    const tokenVersion = empresa ? Number(empresa.token_version) : 1;

    const [accessToken, refreshToken] = await Promise.all([
      signJwt(
        {
          sub: user.id,
          email: user.email,
          rol: user.rol,
          nombreCompleto: user.nombre_completo,
          empresaId: user.empresa_id,
          tokenVersion,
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
          empresaId: user.empresa_id,
          tokenVersion,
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
          empresaId: user.empresa_id,
          username: user.username ?? user.email,
          numeroDocumento: user.numero_documento,
          nombreCompleto: user.nombre_completo,
          email: user.email,
          cargo: user.cargo,
          dependencia: user.dependencia,
          rol: user.rol,
          isActive: user.is_active,
        },
        empresa: empresa
          ? {
              id: empresa.id,
              nit: empresa.nit,
              razonSocial: empresa.razon_social,
              plan: empresa.plan,
              estado: empresa.estado,
              fechaVencimiento: empresa.fecha_vencimiento,
              avisoMensaje: empresa.aviso_mensaje,
              avisoTipo: empresa.aviso_tipo,
            }
          : null,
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

  // Refresh Token verificando licencia y token_version
  if ((pathname === '/api/v1/auth/refresh' || pathname === '/auth/refresh') && request.method === 'POST') {
    const body = await parseJsonBody<{ refreshToken?: string }>(request);
    const token = typeof body?.refreshToken === 'string' ? body.refreshToken.trim() : '';
    if (!token || !env.AUTH_SECRET) {
      return jsonError('Refresh token requerido.', 401, request, env, 'UNAUTHORIZED');
    }
    const payload = await verifyJwt(token, env.AUTH_SECRET);
    if (!payload || payload.type !== 'refresh') {
      return jsonError('Refresh token inválido o expirado.', 401, request, env, 'UNAUTHORIZED');
    }

    const sql = getSql(env);
    const rows = (await sql`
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
    const current = rows[0];
    if (!current || !current.is_active || current.deleted_at) {
      return jsonError('Usuario inactivo o eliminado.', 401, request, env, 'UNAUTHORIZED');
    }
    if (current.empresa_id) {
      if (current.emp_estado !== 'ACTIVO') {
        return jsonError('Entidad suspendida.', 403, request, env, 'TENANT_SUSPENDED');
      }
      if (current.emp_vencimiento && new Date(current.emp_vencimiento).getTime() < Date.now()) {
        return jsonError('Licencia expirada.', 403, request, env, 'LICENSE_EXPIRED');
      }
      if (Number(current.emp_token_version ?? 1) !== Number(payload.tokenVersion ?? 1)) {
        return jsonError('Sesión revocada.', 401, request, env, 'TOKEN_REVOKED');
      }
    }

    const tokenVersion = current.empresa_id ? Number(current.emp_token_version ?? 1) : 1;

    const [accessToken, refreshToken] = await Promise.all([
      signJwt(
        {
          sub: payload.sub,
          email: payload.email,
          rol: payload.rol,
          nombreCompleto: payload.nombreCompleto,
          empresaId: current.empresa_id,
          tokenVersion,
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
          empresaId: current.empresa_id,
          tokenVersion,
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

  // Bootstrap SaaS de entidad + administrador desde NeuroLabs SaaS Admin (X-Master-Key)
  if ((pathname === '/auth/bootstrap-tenant' || pathname === '/api/v1/auth/bootstrap-tenant') && request.method === 'POST') {
    if (!(await isValidMasterKey(request, env))) {
      return jsonError('X-Master-Key inválida o ausente.', 403, request, env, 'FORBIDDEN');
    }

    const body = await parseJsonBody<{
      nit?: string;
      razonSocial?: string;
      plan?: string;
      fechaVencimiento?: string | null;
      maxUsuarios?: number;
      adminUsername?: string;
      adminPassword?: string;
      adminNombre?: string;
    }>(request);

    const nit = typeof body?.nit === 'string' ? body.nit.trim() : '';
    const razonSocial = typeof body?.razonSocial === 'string' ? body.razonSocial.trim() : '';
    const plan = typeof body?.plan === 'string' && body.plan.trim() ? body.plan.trim() : 'INSTITUCIONAL';
    const fechaVencimiento = body?.fechaVencimiento ? String(body.fechaVencimiento) : null;
    const maxUsuarios = Math.max(1, Number(body?.maxUsuarios ?? 25));
    const adminUsername = typeof body?.adminUsername === 'string' ? body.adminUsername.trim().toLowerCase() : '';
    const adminPassword = typeof body?.adminPassword === 'string' ? body.adminPassword : '';
    const adminNombre = typeof body?.adminNombre === 'string' && body.adminNombre.trim()
      ? body.adminNombre.trim()
      : `Administrador ${razonSocial}`;

    if (!nit || !razonSocial || !adminUsername || adminPassword.length < 6) {
      return jsonError(
        'nit, razonSocial, adminUsername y adminPassword (mín. 6 caracteres) son obligatorios.',
        400,
        request,
        env,
        'VALIDATION_ERROR',
      );
    }

    const sql = getSql(env);
    const empRows = (await sql`
      INSERT INTO empresas (
        nit, razon_social, plan, estado, fecha_vencimiento, max_usuarios
      ) VALUES (
        ${nit},
        ${razonSocial},
        ${plan},
        'ACTIVO',
        ${fechaVencimiento}::timestamptz,
        ${maxUsuarios}
      )
      ON CONFLICT (nit) DO UPDATE SET
        razon_social = EXCLUDED.razon_social,
        plan = EXCLUDED.plan,
        fecha_vencimiento = EXCLUDED.fecha_vencimiento,
        max_usuarios = EXCLUDED.max_usuarios,
        estado = 'ACTIVO',
        actualizado_en = NOW()
      RETURNING *
    `) as EmpresaRow[];

    const empresa = empRows[0];
    if (!empresa) {
      return jsonError('No se pudo crear/actualizar la entidad.', 500, request, env);
    }

    const passwordHash = await hashPasswordPbkdf2(adminPassword);
    const cleanNit = nit.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'entidad';
    const adminEmail = adminUsername.includes('@')
      ? adminUsername
      : `${adminUsername}@${cleanNit}.cultura.local`;
    const numeroDocumento = `ADM-${cleanNit}-${adminUsername}`.slice(0, 30);

    const existingUsers = (await sql`
      SELECT id FROM usuarios
      WHERE (empresa_id = ${empresa.id}::uuid AND LOWER(COALESCE(username, '')) = ${adminUsername})
         OR LOWER(email) = ${adminEmail}
      LIMIT 1
    `) as Array<{ id: string }>;

    let adminUserId = existingUsers[0]?.id ?? '';
    if (adminUserId) {
      await sql`
        UPDATE usuarios
        SET empresa_id = ${empresa.id}::uuid,
            username = ${adminUsername},
            nombre_completo = ${adminNombre},
            password_hash = ${passwordHash},
            rol = 'SUPER_ADMIN',
            is_active = TRUE,
            deleted_at = NULL,
            failed_login_attempts = 0,
            locked_until = NULL
        WHERE id = ${adminUserId}::uuid
      `;
    } else {
      const insertedUser = (await sql`
        INSERT INTO usuarios (
          empresa_id, username, numero_documento, nombre_completo, email, password_hash, cargo, dependencia, rol
        ) VALUES (
          ${empresa.id}::uuid,
          ${adminUsername},
          ${numeroDocumento},
          ${adminNombre},
          ${adminEmail},
          ${passwordHash},
          'Administrador Principal',
          'Dirección TIC y Control Patrimonial',
          'SUPER_ADMIN'
        )
        RETURNING id
      `) as Array<{ id: string }>;
      adminUserId = insertedUser[0]?.id ?? '';
    }

    if (adminUserId) {
      await writeAuditLog(sql, {
        tablaAfectada: 'empresas',
        registroId: empresa.id,
        accion: 'INSERT',
        usuarioId: adminUserId,
        ipAddress: getClientIp(request),
        datosAnteriores: null,
        datosNuevos: { nit, razonSocial, plan, adminUsername, bootstrapTenant: true },
      });
    }

    return jsonOk(
      {
        ok: true,
        message: 'Entidad y administrador aprovisionados correctamente.',
        empresa,
        admin: {
          id: adminUserId,
          username: adminUsername,
          email: adminEmail,
          nombreCompleto: adminNombre,
          rol: 'SUPER_ADMIN',
        },
      },
      201,
      request,
      env,
    );
  }

  // Bootstrap individual de usuario SUPER_ADMIN (protegido por X-Master-Key)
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
        numero_documento, username, nombre_completo, email, password_hash, cargo, dependencia, rol
      ) VALUES (
        ${numeroDocumento},
        ${email},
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

    return jsonOk({ ok: true, message: 'Usuario bootstrap configurado en Neon.', usuario: created }, 201, request, env);
  }

  return null;
}
