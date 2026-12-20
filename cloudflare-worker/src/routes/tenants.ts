import { hashPasswordPbkdf2 } from '../lib/crypto';
import { getSql, writeAuditLog } from '../lib/db';
import { getClientIp, isValidMasterKey, jsonError, jsonOk, parseJsonBody } from '../lib/http';
import type { AvisoTipo, EmpresaRow, EstadoEmpresa, Rol, UsuarioRow, WorkerEnv } from '../types';

async function findEmpresaByIdOrNit(
  sql: ReturnType<typeof getSql>,
  empresaIdOrNit: string,
): Promise<EmpresaRow | null> {
  const key = empresaIdOrNit.trim();
  if (!key) return null;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
  const rows = (await sql`
    SELECT * FROM empresas
    WHERE (${isUuid}::boolean AND id::text = ${key}) OR LOWER(nit) = LOWER(${key})
    LIMIT 1
  `) as EmpresaRow[];
  return rows[0] ?? null;
}

function normalizeRol(input?: string): Rol {
  const upper = (input ?? 'CUENTADANTE').trim().toUpperCase();
  if (upper === 'ADMIN' || upper === 'SUPER_ADMIN') return 'SUPER_ADMIN';
  if (upper === 'ALMACENISTA') return 'ALMACENISTA';
  if (upper === 'AUDITOR') return 'AUDITOR';
  return 'CUENTADANTE';
}

export async function handleTenantsRoutes(
  request: Request,
  env: WorkerEnv,
  pathname: string,
  url: URL,
): Promise<Response | null> {
  const cleanPath = pathname.replace(/^\/api\/v1/, '') || '/';
  if (!cleanPath.startsWith('/admin/tenants')) {
    return null;
  }

  if (!(await isValidMasterKey(request, env))) {
    return jsonError('X-Master-Key inválida o ausente.', 403, request, env, 'FORBIDDEN');
  }

  const sql = getSql(env);

  // 1. GET /admin/tenants
  if (cleanPath === '/admin/tenants' && request.method === 'GET') {
    const rows = (await sql`
      SELECT
        e.*,
        (SELECT COUNT(*)::int FROM usuarios u WHERE u.empresa_id = e.id AND u.deleted_at IS NULL AND u.is_active = TRUE) AS total_usuarios,
        (SELECT COUNT(*)::int FROM bienes b WHERE b.empresa_id = e.id AND b.deleted_at IS NULL) AS total_registros,
        (SELECT COUNT(*)::int FROM movimientos m WHERE m.empresa_id = e.id) AS total_facturas,
        (
          SELECT COALESCE(u2.username, u2.email)
          FROM usuarios u2
          WHERE u2.empresa_id = e.id AND u2.rol = 'SUPER_ADMIN' AND u2.deleted_at IS NULL
          ORDER BY u2.created_at ASC
          LIMIT 1
        ) AS admin_username
      FROM empresas e
      ORDER BY e.creado_en DESC
    `) as Array<
      EmpresaRow & {
        total_usuarios: number;
        total_registros: number;
        total_facturas: number;
        admin_username: string | null;
      }
    >;

    const empresas = rows.map((e) => ({
      id: e.id,
      nit: e.nit,
      razon_social: e.razon_social,
      plan: e.plan,
      estado: e.estado,
      fecha_vencimiento: e.fecha_vencimiento,
      max_usuarios: e.max_usuarios,
      token_version: e.token_version,
      aviso_mensaje: e.aviso_mensaje,
      aviso_tipo: e.aviso_tipo,
      ultima_version_app: e.ultima_version_app,
      ultimo_acceso_en: e.ultimo_acceso_en,
      creado_en: e.creado_en,
      actualizado_en: e.actualizado_en,
      total_usuarios: e.total_usuarios ?? 0,
      total_registros: e.total_registros ?? 0,
      total_facturas: e.total_facturas ?? 0,
      admin_username: e.admin_username,
      ultima_sincronizacion: e.ultimo_acceso_en ?? e.actualizado_en,
    }));

    return jsonOk({ ok: true, empresas }, 200, request, env);
  }

  // 2. POST /admin/tenants/status
  if (cleanPath === '/admin/tenants/status' && request.method === 'POST') {
    const body = await parseJsonBody<{
      empresaIdOrNit?: string;
      estado?: EstadoEmpresa;
      plan?: string;
      fechaVencimiento?: string | null;
      maxUsuarios?: number;
      avisoTipo?: AvisoTipo;
      avisoMensaje?: string | null;
      revocarSesiones?: boolean;
    }>(request);

    const key = typeof body?.empresaIdOrNit === 'string' ? body.empresaIdOrNit : '';
    const empresa = await findEmpresaByIdOrNit(sql, key);
    if (!empresa) {
      return jsonError('Entidad no encontrada.', 404, request, env, 'NOT_FOUND');
    }

    const nextEstado: EstadoEmpresa =
      body?.estado === 'SUSPENDIDO' || body?.estado === 'ACTIVO' ? body.estado : empresa.estado;
    const nextPlan = typeof body?.plan === 'string' && body.plan.trim() ? body.plan.trim() : empresa.plan;
    const nextVencimiento =
      body?.fechaVencimiento !== undefined ? body.fechaVencimiento : empresa.fecha_vencimiento;
    const nextMaxUsuarios =
      body?.maxUsuarios !== undefined ? Math.max(1, Number(body.maxUsuarios)) : empresa.max_usuarios;
    const nextAvisoTipo: AvisoTipo =
      body?.avisoTipo === 'INFO' || body?.avisoTipo === 'WARNING' || body?.avisoTipo === 'CRITICAL'
        ? body.avisoTipo
        : empresa.aviso_tipo;
    const nextAvisoMensaje =
      body?.avisoMensaje !== undefined ? body.avisoMensaje : empresa.aviso_mensaje;

    const shouldBumpToken = Boolean(body?.revocarSesiones) || nextEstado === 'SUSPENDIDO';
    const nextTokenVersion = shouldBumpToken ? Number(empresa.token_version) + 1 : Number(empresa.token_version);

    const updatedRows = (await sql`
      UPDATE empresas
      SET
        estado = ${nextEstado},
        plan = ${nextPlan},
        fecha_vencimiento = ${nextVencimiento}::timestamptz,
        max_usuarios = ${nextMaxUsuarios},
        aviso_tipo = ${nextAvisoTipo},
        aviso_mensaje = ${nextAvisoMensaje},
        token_version = ${nextTokenVersion},
        actualizado_en = NOW()
      WHERE id = ${empresa.id}::uuid
      RETURNING *
    `) as EmpresaRow[];

    const updated = updatedRows[0] ?? empresa;

    await writeAuditLog(sql, {
      tablaAfectada: 'empresas',
      registroId: empresa.id,
      accion: 'UPDATE',
      usuarioId: null,
      ipAddress: getClientIp(request),
      datosAnteriores: {
        estado: empresa.estado,
        plan: empresa.plan,
        token_version: empresa.token_version,
      },
      datosNuevos: {
        estado: updated.estado,
        plan: updated.plan,
        token_version: updated.token_version,
        aviso_mensaje: updated.aviso_mensaje,
        aviso_tipo: updated.aviso_tipo,
      },
    });

    return jsonOk({ ok: true, empresa: updated }, 200, request, env);
  }

  // 3. POST /admin/tenants/reset-password
  if (cleanPath === '/admin/tenants/reset-password' && request.method === 'POST') {
    const body = await parseJsonBody<{
      empresaIdOrNit?: string;
      username?: string;
      newPassword?: string;
    }>(request);

    const key = typeof body?.empresaIdOrNit === 'string' ? body.empresaIdOrNit : '';
    const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    if (!key || !username || newPassword.length < 6) {
      return jsonError(
        'Se requiere empresaIdOrNit, username y newPassword (mínimo 6 caracteres).',
        400,
        request,
        env,
        'VALIDATION_ERROR',
      );
    }

    const empresa = await findEmpresaByIdOrNit(sql, key);
    if (!empresa) {
      return jsonError('Entidad no encontrada.', 404, request, env, 'NOT_FOUND');
    }

    const userRows = (await sql`
      SELECT id FROM usuarios
      WHERE empresa_id = ${empresa.id}::uuid
        AND (LOWER(COALESCE(username, '')) = ${username} OR LOWER(email) = ${username})
        AND deleted_at IS NULL
      LIMIT 1
    `) as Array<{ id: string }>;
    const user = userRows[0];
    if (!user) {
      return jsonError(`Usuario '${username}' no encontrado en la entidad.`, 404, request, env, 'NOT_FOUND');
    }

    const passwordHash = await hashPasswordPbkdf2(newPassword);
    await sql`
      UPDATE usuarios
      SET password_hash = ${passwordHash}, failed_login_attempts = 0, locked_until = NULL
      WHERE id = ${user.id}::uuid
    `;

    await writeAuditLog(sql, {
      tablaAfectada: 'usuarios',
      registroId: user.id,
      accion: 'UPDATE',
      usuarioId: null,
      ipAddress: getClientIp(request),
      datosAnteriores: null,
      datosNuevos: { passwordResetByMaster: true, username },
    });

    return jsonOk({ ok: true, message: `Contraseña actualizada para ${username}.` }, 200, request, env);
  }

  // 4. GET /admin/tenants/users?empresaIdOrNit=...
  if (cleanPath === '/admin/tenants/users' && request.method === 'GET') {
    const key = url.searchParams.get('empresaIdOrNit') ?? '';
    const empresa = await findEmpresaByIdOrNit(sql, key);
    if (!empresa) {
      return jsonError('Entidad no encontrada.', 404, request, env, 'NOT_FOUND');
    }

    const users = (await sql`
      SELECT id, username, email, nombre_completo, rol, is_active, created_at
      FROM usuarios
      WHERE empresa_id = ${empresa.id}::uuid AND deleted_at IS NULL
      ORDER BY created_at ASC
    `) as UsuarioRow[];

    return jsonOk(
      {
        ok: true,
        empresa: {
          id: empresa.id,
          nit: empresa.nit,
          razon_social: empresa.razon_social,
          max_usuarios: empresa.max_usuarios,
        },
        usuarios: users.map((u) => ({
          id: u.id,
          username: u.username ?? u.email,
          nombre_completo: u.nombre_completo,
          rol: u.rol,
          activo: u.is_active,
          creado_en: u.created_at,
        })),
      },
      200,
      request,
      env,
    );
  }

  // 5. POST /admin/tenants/users
  if (cleanPath === '/admin/tenants/users' && request.method === 'POST') {
    const body = await parseJsonBody<{
      empresaIdOrNit?: string;
      username?: string;
      password?: string;
      nombreCompleto?: string;
      nombre_completo?: string;
      rol?: string;
      email?: string;
      numeroDocumento?: string;
      activo?: boolean;
    }>(request);

    const key = typeof body?.empresaIdOrNit === 'string' ? body.empresaIdOrNit : '';
    const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';
    const nombreCompleto =
      typeof body?.nombreCompleto === 'string' && body.nombreCompleto.trim()
        ? body.nombreCompleto.trim()
        : typeof body?.nombre_completo === 'string'
          ? body.nombre_completo.trim()
          : '';
    const rol = normalizeRol(body?.rol);
    const activo = body?.activo !== undefined ? Boolean(body.activo) : true;

    if (!key || !username || !nombreCompleto) {
      return jsonError('empresaIdOrNit, username y nombreCompleto son obligatorios.', 400, request, env, 'VALIDATION_ERROR');
    }

    const empresa = await findEmpresaByIdOrNit(sql, key);
    if (!empresa) {
      return jsonError('Entidad no encontrada.', 404, request, env, 'NOT_FOUND');
    }

    const existingRows = (await sql`
      SELECT * FROM usuarios
      WHERE empresa_id = ${empresa.id}::uuid
        AND (LOWER(COALESCE(username, '')) = ${username} OR LOWER(email) = ${username})
      LIMIT 1
    `) as UsuarioRow[];
    const existing = existingRows[0];

    if (existing) {
      if (activo && !existing.is_active) {
        const countRows = (await sql`
          SELECT COUNT(*)::int AS total FROM usuarios
          WHERE empresa_id = ${empresa.id}::uuid AND is_active = TRUE AND deleted_at IS NULL
        `) as Array<{ total: number }>;
        if ((countRows[0]?.total ?? 0) >= empresa.max_usuarios) {
          return jsonError(
            `Límite máximo de usuarios (${empresa.max_usuarios}) alcanzado para esta entidad.`,
            400,
            request,
            env,
            'MAX_USERS_REACHED',
          );
        }
      }

      const passwordHash =
        typeof body?.password === 'string' && body.password.length >= 6
          ? await hashPasswordPbkdf2(body.password)
          : existing.password_hash;

      const updatedRows = (await sql`
        UPDATE usuarios
        SET
          nombre_completo = ${nombreCompleto},
          rol = ${rol},
          password_hash = ${passwordHash},
          is_active = ${activo},
          deleted_at = NULL
        WHERE id = ${existing.id}::uuid
        RETURNING id, username, email, nombre_completo, rol, is_active, created_at
      `) as UsuarioRow[];
      const u = updatedRows[0] ?? existing;

      return jsonOk(
        {
          ok: true,
          usuario: {
            id: u.id,
            username: u.username ?? u.email,
            nombre_completo: u.nombre_completo,
            rol: u.rol,
            activo: u.is_active,
            creado_en: u.created_at,
          },
        },
        200,
        request,
        env,
      );
    }

    if (!body?.password || body.password.length < 6) {
      return jsonError('Contraseña de al menos 6 caracteres requerida para nuevo usuario.', 400, request, env, 'VALIDATION_ERROR');
    }

    if (activo) {
      const countRows = (await sql`
        SELECT COUNT(*)::int AS total FROM usuarios
        WHERE empresa_id = ${empresa.id}::uuid AND is_active = TRUE AND deleted_at IS NULL
      `) as Array<{ total: number }>;
      if ((countRows[0]?.total ?? 0) >= empresa.max_usuarios) {
        return jsonError(
          `Límite máximo de usuarios (${empresa.max_usuarios}) alcanzado para esta entidad.`,
          400,
          request,
          env,
          'MAX_USERS_REACHED',
        );
      }
    }

    const cleanNit = empresa.nit.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'entidad';
    const resolvedEmail =
      typeof body?.email === 'string' && body.email.trim()
        ? body.email.toLowerCase().trim()
        : username.includes('@')
          ? username
          : `${username}@${cleanNit}.cultura.local`;
    const resolvedDoc =
      typeof body?.numeroDocumento === 'string' && body.numeroDocumento.trim()
        ? body.numeroDocumento.trim()
        : `USR-${cleanNit}-${username}-${Date.now().toString().slice(-4)}`.slice(0, 30);

    const passwordHash = await hashPasswordPbkdf2(body.password);
    const inserted = (await sql`
      INSERT INTO usuarios (
        empresa_id, username, numero_documento, nombre_completo, email, password_hash, rol, is_active
      ) VALUES (
        ${empresa.id}::uuid,
        ${username},
        ${resolvedDoc},
        ${nombreCompleto},
        ${resolvedEmail},
        ${passwordHash},
        ${rol},
        ${activo}
      )
      RETURNING id, username, email, nombre_completo, rol, is_active, created_at
    `) as UsuarioRow[];

    const created = inserted[0];
    if (!created) return jsonError('Error creando usuario.', 500, request, env);

    await writeAuditLog(sql, {
      tablaAfectada: 'usuarios',
      registroId: created.id,
      accion: 'INSERT',
      usuarioId: null,
      ipAddress: getClientIp(request),
      datosAnteriores: null,
      datosNuevos: { empresaId: empresa.id, username, rol },
    });

    return jsonOk(
      {
        ok: true,
        usuario: {
          id: created.id,
          username: created.username ?? created.email,
          nombre_completo: created.nombre_completo,
          rol: created.rol,
          activo: created.is_active,
          creado_en: created.created_at,
        },
      },
      201,
      request,
      env,
    );
  }

  // 6. POST /admin/tenants/users/toggle
  if (cleanPath === '/admin/tenants/users/toggle' && request.method === 'POST') {
    const body = await parseJsonBody<{ userId?: string; activo?: boolean }>(request);
    const userId = typeof body?.userId === 'string' ? body.userId.trim() : '';
    if (!userId || body?.activo === undefined) {
      return jsonError('userId y activo son obligatorios.', 400, request, env, 'VALIDATION_ERROR');
    }

    const activo = Boolean(body.activo);
    const userRows = (await sql`SELECT * FROM usuarios WHERE id = ${userId}::uuid LIMIT 1`) as UsuarioRow[];
    const user = userRows[0];
    if (!user) return jsonError('Usuario no encontrado.', 404, request, env, 'NOT_FOUND');

    if (activo && !user.is_active && user.empresa_id) {
      const empRows = (await sql`SELECT max_usuarios FROM empresas WHERE id = ${user.empresa_id}::uuid LIMIT 1`) as Array<{ max_usuarios: number }>;
      const maxUsuarios = empRows[0]?.max_usuarios ?? 25;
      const countRows = (await sql`
        SELECT COUNT(*)::int AS total FROM usuarios
        WHERE empresa_id = ${user.empresa_id}::uuid AND is_active = TRUE AND deleted_at IS NULL
      `) as Array<{ total: number }>;
      if ((countRows[0]?.total ?? 0) >= maxUsuarios) {
        return jsonError(
          `Límite máximo de usuarios (${maxUsuarios}) alcanzado para esta entidad.`,
          400,
          request,
          env,
          'MAX_USERS_REACHED',
        );
      }
    }

    await sql`
      UPDATE usuarios
      SET is_active = ${activo}, deleted_at = NULL
      WHERE id = ${userId}::uuid
    `;

    await writeAuditLog(sql, {
      tablaAfectada: 'usuarios',
      registroId: userId,
      accion: 'UPDATE',
      usuarioId: null,
      ipAddress: getClientIp(request),
      datosAnteriores: { isActive: user.is_active },
      datosNuevos: { isActive: activo, toggledByMaster: true },
    });

    return jsonOk({ ok: true, userId, activo }, 200, request, env);
  }

  // 7. GET /admin/tenants/backup?empresaIdOrNit=...
  if (cleanPath === '/admin/tenants/backup' && request.method === 'GET') {
    const key = url.searchParams.get('empresaIdOrNit') ?? '';
    const empresa = await findEmpresaByIdOrNit(sql, key);
    if (!empresa) {
      return jsonError('Entidad no encontrada.', 404, request, env, 'NOT_FOUND');
    }

    const [sedes, categorias, usuarios, bienes, movimientos] = await Promise.all([
      sql`SELECT * FROM sedes WHERE empresa_id = ${empresa.id}::uuid ORDER BY created_at ASC`,
      sql`SELECT * FROM categorias WHERE empresa_id = ${empresa.id}::uuid ORDER BY created_at ASC`,
      sql`
        SELECT id, empresa_id, username, numero_documento, nombre_completo, email, telefono, cargo, dependencia, rol, is_active, created_at, updated_at, deleted_at
        FROM usuarios
        WHERE empresa_id = ${empresa.id}::uuid
        ORDER BY created_at ASC
      `,
      sql`SELECT * FROM bienes WHERE empresa_id = ${empresa.id}::uuid ORDER BY created_at ASC`,
      sql`SELECT * FROM movimientos WHERE empresa_id = ${empresa.id}::uuid ORDER BY created_at ASC`,
    ]);

    const totalRegistros =
      (sedes as unknown[]).length +
      (categorias as unknown[]).length +
      (usuarios as unknown[]).length +
      (bienes as unknown[]).length +
      (movimientos as unknown[]).length;

    return jsonOk(
      {
        ok: true,
        exportedAt: new Date().toISOString(),
        empresa: {
          id: empresa.id,
          nit: empresa.nit,
          razon_social: empresa.razon_social,
          plan: empresa.plan,
          estado: empresa.estado,
        },
        totalRegistros,
        registros: {
          sedes,
          categorias,
          usuarios,
          bienes,
          movimientos,
        },
      },
      200,
      request,
      env,
    );
  }

  return null;
}
