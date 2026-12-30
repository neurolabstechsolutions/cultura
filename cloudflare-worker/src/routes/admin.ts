import { hashPasswordPbkdf2 } from '../lib/crypto';
import { getSql, writeAuditLog } from '../lib/db';
import { authenticateRequest, getClientIp, jsonError, jsonOk, parseJsonBody } from '../lib/http';
import type { CategoriaRow, Rol, SedeRow, TipoBien, UsuarioRow, WorkerEnv } from '../types';

function mapSede(row: SedeRow) {
  return {
    id: row.id,
    nombre: row.nombre,
    codigo: row.codigo,
    direccion: row.direccion,
    telefono: row.telefono,
    responsableNombre: row.responsable_nombre,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapCategoria(row: CategoriaRow) {
  return {
    id: row.id,
    nombre: row.nombre,
    descripcion: row.descripcion,
    tipoBien: row.tipo_bien,
    vidaUtilMeses: row.vida_util_meses,
    codigoContable: row.codigo_contable,
    isActive: row.is_active,
  };
}

function mapUsuario(row: UsuarioRow) {
  return {
    id: row.id,
    numeroDocumento: row.numero_documento,
    nombreCompleto: row.nombre_completo,
    email: row.email,
    telefono: row.telefono,
    cargo: row.cargo,
    dependencia: row.dependencia,
    rol: row.rol,
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}

export async function handleAdminCatalogRoutes(
  request: Request,
  env: WorkerEnv,
  pathname: string,
  url: URL,
): Promise<Response | null> {
  const sql = getSql(env);

  // ============================================================================
  // SEDES
  // ============================================================================
  if (pathname === '/api/v1/sedes' && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);

    const rows = (await sql`
      SELECT * FROM sedes
      WHERE deleted_at IS NULL
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      ORDER BY nombre ASC
    `) as SedeRow[];
    return jsonOk(rows.map(mapSede), 200, request, env);
  }

  if (pathname === '/api/v1/sedes' && request.method === 'POST') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);

    const body = await parseJsonBody<{
      nombre?: string;
      codigo?: string;
      direccion?: string;
      telefono?: string;
      responsableNombre?: string;
    }>(request);

    if (!body?.nombre || !body?.codigo) {
      return jsonError('Nombre y código de sede son obligatorios.', 400, request, env, 'VALIDATION_ERROR');
    }

    const inserted = (await sql`
      INSERT INTO sedes (empresa_id, nombre, codigo, direccion, telefono, responsable_nombre)
      VALUES (
        ${auth.empresaId}::uuid,
        ${body.nombre.trim()},
        ${body.codigo.trim().toUpperCase()},
        ${body.direccion ?? null},
        ${body.telefono ?? null},
        ${body.responsableNombre ?? null}
      )
      RETURNING *
    `) as SedeRow[];

    const created = inserted[0];
    if (!created) return jsonError('Error creando sede.', 500, request, env);

    await writeAuditLog(sql, {
      empresaId: auth.empresaId,
      tablaAfectada: 'sedes',
      registroId: created.id,
      accion: 'INSERT',
      usuarioId: auth.isMasterKey ? null : auth.userId,
      ipAddress: getClientIp(request),
      datosAnteriores: null,
      datosNuevos: mapSede(created),
    });

    return jsonOk(mapSede(created), 201, request, env);
  }

  const sedeMatch = pathname.match(/^\/api\/v1\/sedes\/([0-9a-fA-F-]+)$/);
  if (sedeMatch) {
    const id = sedeMatch[1] ?? '';
    if (request.method === 'GET') {
      const { auth, errorResponse } = await authenticateRequest(request, env);
      if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
      const rows = (await sql`
        SELECT * FROM sedes
        WHERE id = ${id}::uuid
          AND deleted_at IS NULL
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
        LIMIT 1
      `) as SedeRow[];
      const row = rows[0];
      return row ? jsonOk(mapSede(row), 200, request, env) : jsonError('Sede no encontrada.', 404, request, env);
    }
    if (request.method === 'PATCH') {
      const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN']);
      if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
      const prevRows = (await sql`
        SELECT * FROM sedes
        WHERE id = ${id}::uuid
          AND deleted_at IS NULL
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
        LIMIT 1
      `) as SedeRow[];
      const prev = prevRows[0];
      if (!prev) return jsonError('Sede no encontrada.', 404, request, env);

      const body = await parseJsonBody<{
        nombre?: string;
        direccion?: string;
        telefono?: string;
        responsableNombre?: string;
        isActive?: boolean;
      }>(request);

      const updatedRows = (await sql`
        UPDATE sedes
        SET
          nombre = ${body?.nombre ?? prev.nombre},
          direccion = ${body?.direccion !== undefined ? body.direccion : prev.direccion},
          telefono = ${body?.telefono !== undefined ? body.telefono : prev.telefono},
          responsable_nombre = ${body?.responsableNombre !== undefined ? body.responsableNombre : prev.responsable_nombre},
          is_active = ${body?.isActive !== undefined ? body.isActive : prev.is_active}
        WHERE id = ${id}::uuid
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
        RETURNING *
      `) as SedeRow[];
      const updated = updatedRows[0] ?? prev;

      await writeAuditLog(sql, {
        empresaId: auth.empresaId,
        tablaAfectada: 'sedes',
        registroId: id,
        accion: 'UPDATE',
        usuarioId: auth.isMasterKey ? null : auth.userId,
        ipAddress: getClientIp(request),
        datosAnteriores: mapSede(prev),
        datosNuevos: mapSede(updated),
      });
      return jsonOk(mapSede(updated), 200, request, env);
    }
    if (request.method === 'DELETE') {
      const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN']);
      if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
      const prevRows = (await sql`
        SELECT * FROM sedes
        WHERE id = ${id}::uuid
          AND deleted_at IS NULL
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
        LIMIT 1
      `) as SedeRow[];
      const prev = prevRows[0];
      if (!prev) return jsonError('Sede no encontrada.', 404, request, env);

      await sql`
        UPDATE sedes
        SET deleted_at = NOW(), is_active = FALSE
        WHERE id = ${id}::uuid
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      `;
      await writeAuditLog(sql, {
        empresaId: auth.empresaId,
        tablaAfectada: 'sedes',
        registroId: id,
        accion: 'SOFT_DELETE',
        usuarioId: auth.isMasterKey ? null : auth.userId,
        ipAddress: getClientIp(request),
        datosAnteriores: mapSede(prev),
        datosNuevos: { deletedAt: new Date().toISOString(), isActive: false },
      });
      return jsonOk({ message: 'Sede inactivada mediante borrado lógico.' }, 200, request, env);
    }
  }

  // ============================================================================
  // CATEGORÍAS
  // ============================================================================
  if (pathname === '/api/v1/categorias' && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
    const rows = (await sql`
      SELECT * FROM categorias
      WHERE is_active = TRUE
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid OR empresa_id IS NULL)
      ORDER BY tipo_bien, nombre ASC
    `) as CategoriaRow[];
    return jsonOk(rows.map(mapCategoria), 200, request, env);
  }

  if (pathname === '/api/v1/categorias' && request.method === 'POST') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
    const body = await parseJsonBody<{
      nombre?: string;
      descripcion?: string;
      tipoBien?: TipoBien;
      vidaUtilMeses?: number;
      codigoContable?: string;
    }>(request);

    if (!body?.nombre || !body?.tipoBien) {
      return jsonError('Nombre y tipoBien son obligatorios.', 400, request, env, 'VALIDATION_ERROR');
    }

    const inserted = (await sql`
      INSERT INTO categorias (empresa_id, nombre, descripcion, tipo_bien, vida_util_meses, codigo_contable)
      VALUES (
        ${auth.empresaId}::uuid,
        ${body.nombre.trim()},
        ${body.descripcion ?? null},
        ${body.tipoBien},
        ${Number(body.vidaUtilMeses ?? 0)},
        ${body.codigoContable ?? null}
      )
      RETURNING *
    `) as CategoriaRow[];
    const created = inserted[0];
    if (!created) return jsonError('No se pudo crear la categoría.', 500, request, env);

    await writeAuditLog(sql, {
      empresaId: auth.empresaId,
      tablaAfectada: 'categorias',
      registroId: created.id,
      accion: 'INSERT',
      usuarioId: auth.isMasterKey ? null : auth.userId,
      ipAddress: getClientIp(request),
      datosAnteriores: null,
      datosNuevos: mapCategoria(created),
    });
    return jsonOk(mapCategoria(created), 201, request, env);
  }

  // ============================================================================
  // USUARIOS
  // ============================================================================
  if (pathname === '/api/v1/usuarios' && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA', 'AUDITOR']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);

    const page = Math.max(1, Number(url.searchParams.get('page') ?? 1));
    const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit') ?? 50)));
    const offset = (page - 1) * limit;

    const [rawRows, rawCountRows] = await Promise.all([
      sql`
        SELECT * FROM usuarios
        WHERE deleted_at IS NULL
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
        ORDER BY nombre_completo ASC
        LIMIT ${limit} OFFSET ${offset}
      `,
      sql`
        SELECT COUNT(*)::int AS total FROM usuarios
        WHERE deleted_at IS NULL
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      `,
    ]);
    const rows = rawRows as UsuarioRow[];
    const countRows = rawCountRows as Array<{ total: number }>;

    const total = countRows[0]?.total ?? 0;
    return jsonOk(
      {
        data: rows.map(mapUsuario),
        meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
      },
      200,
      request,
      env,
    );
  }

  if (pathname === '/api/v1/usuarios' && request.method === 'POST') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);

    const body = await parseJsonBody<{
      numeroDocumento?: string;
      nombreCompleto?: string;
      email?: string;
      password?: string;
      telefono?: string;
      cargo?: string;
      dependencia?: string;
      rol?: Rol;
    }>(request);

    if (!body?.numeroDocumento || !body?.nombreCompleto || !body?.email || !body?.password) {
      return jsonError('Documento, nombre, correo y contraseña inicial son obligatorios.', 400, request, env, 'VALIDATION_ERROR');
    }

    if (auth.empresaId) {
      const empRows = (await sql`SELECT max_usuarios FROM empresas WHERE id = ${auth.empresaId}::uuid LIMIT 1`) as Array<{ max_usuarios: number }>;
      const maxUsuarios = empRows[0]?.max_usuarios ?? 25;
      const countRows = (await sql`
        SELECT COUNT(*)::int AS total FROM usuarios
        WHERE empresa_id = ${auth.empresaId}::uuid AND is_active = TRUE AND deleted_at IS NULL
      `) as Array<{ total: number }>;
      if ((countRows[0]?.total ?? 0) >= maxUsuarios) {
        return jsonError(
          `Ha alcanzado el límite de ${maxUsuarios} usuario(s) de su plan actual.`,
          400,
          request,
          env,
          'MAX_USERS_REACHED',
        );
      }
    }

    const cleanEmail = body.email.toLowerCase().trim();
    const dupRows = (await sql`
      SELECT id FROM usuarios WHERE LOWER(email) = ${cleanEmail} AND deleted_at IS NULL LIMIT 1
    `) as Array<{ id: string }>;
    if (dupRows[0]) {
      return jsonError('Ya existe un usuario registrado con ese correo institucional.', 409, request, env, 'CONFLICT');
    }

    const passwordHash = await hashPasswordPbkdf2(body.password);
    const inserted = (await sql`
      INSERT INTO usuarios (
        empresa_id, username, numero_documento, nombre_completo, email, password_hash, telefono, cargo, dependencia, rol
      ) VALUES (
        ${auth.empresaId}::uuid,
        ${cleanEmail},
        ${body.numeroDocumento.trim()},
        ${body.nombreCompleto.trim()},
        ${cleanEmail},
        ${passwordHash},
        ${body.telefono ?? null},
        ${body.cargo ?? null},
        ${body.dependencia ?? null},
        ${body.rol ?? 'CUENTADANTE'}
      )
      RETURNING *
    `) as UsuarioRow[];

    const created = inserted[0];
    if (!created) return jsonError('No se pudo crear el usuario.', 500, request, env);

    await writeAuditLog(sql, {
      empresaId: auth.empresaId,
      tablaAfectada: 'usuarios',
      registroId: created.id,
      accion: 'INSERT',
      usuarioId: auth.isMasterKey ? null : auth.userId,
      ipAddress: getClientIp(request),
      datosAnteriores: null,
      datosNuevos: mapUsuario(created),
    });

    return jsonOk(mapUsuario(created), 201, request, env);
  }

  const usuarioMatch = pathname.match(/^\/api\/v1\/usuarios\/([0-9a-fA-F-]+)$/);
  if (usuarioMatch) {
    const id = usuarioMatch[1] ?? '';
    if (request.method === 'DELETE') {
      const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN']);
      if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
      const prevRows = (await sql`
        SELECT * FROM usuarios
        WHERE id = ${id}::uuid
          AND deleted_at IS NULL
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
        LIMIT 1
      `) as UsuarioRow[];
      const prev = prevRows[0];
      if (!prev) return jsonError('Usuario no encontrado.', 404, request, env);

      await sql`
        UPDATE usuarios
        SET deleted_at = NOW(), is_active = FALSE
        WHERE id = ${id}::uuid
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      `;
      await writeAuditLog(sql, {
        empresaId: auth.empresaId,
        tablaAfectada: 'usuarios',
        registroId: id,
        accion: 'SOFT_DELETE',
        usuarioId: auth.isMasterKey ? null : auth.userId,
        ipAddress: getClientIp(request),
        datosAnteriores: mapUsuario(prev),
        datosNuevos: { deletedAt: new Date().toISOString(), isActive: false },
      });
      return jsonOk({ message: 'Usuario inactivado mediante borrado lógico.' }, 200, request, env);
    }
  }

  return null;
}
