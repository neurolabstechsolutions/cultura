import { sha256Hex } from '../lib/crypto';
import { getSql, writeAuditLog } from '../lib/db';
import { authenticateRequest, getClientIp, jsonError, jsonOk, parseJsonBody } from '../lib/http';
import type { WorkerEnv } from '../types';

export async function handleBajasRoutes(
  request: Request,
  env: WorkerEnv,
  pathname: string,
): Promise<Response | null> {
  const sql = getSql(env);

  if (pathname === '/api/v1/bajas/pendientes' && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA', 'AUDITOR']);
    if (errorResponse) return errorResponse;
    const empresaId = auth?.empresaId ?? null;

    const rows = (await sql`
      SELECT b.*, s.nombre AS sede_nombre, c.nombre AS cat_nombre, u.nombre_completo AS cuentadante_nombre
      FROM bienes b
      JOIN sedes s ON s.id = b.sede_actual_id
      JOIN categorias c ON c.id = b.categoria_id
      LEFT JOIN usuarios u ON u.id = b.cuentadante_actual_id
      WHERE b.deleted_at IS NULL
        AND b.estado_operativo = 'EN_PROCESO_BAJA'
        AND (${empresaId}::uuid IS NULL OR b.empresa_id = ${empresaId}::uuid)
      ORDER BY b.updated_at DESC
    `) as Array<Record<string, unknown>>;

    const data = rows.map((r) => ({
      id: r.id,
      placaInventario: r.placa_inventario,
      nombre: r.nombre,
      estadoFisico: r.estado_fisico,
      estadoOperativo: r.estado_operativo,
      valorAdquisicion: Number(r.valor_adquisicion),
      sedeActual: { nombre: r.sede_nombre },
      categoria: { nombre: r.cat_nombre },
      cuentadanteActual: r.cuentadante_nombre ? { nombreCompleto: r.cuentadante_nombre } : null,
      updatedAt: r.updated_at,
    }));

    return jsonOk({ data, meta: { total: data.length } }, 200, request, env);
  }

  if (pathname === '/api/v1/bajas/historico' && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA', 'AUDITOR']);
    if (errorResponse) return errorResponse;
    const empresaId = auth?.empresaId ?? null;

    const rows = (await sql`
      SELECT b.*, s.nombre AS sede_nombre, c.nombre AS cat_nombre
      FROM bienes b
      JOIN sedes s ON s.id = b.sede_actual_id
      JOIN categorias c ON c.id = b.categoria_id
      WHERE b.deleted_at IS NULL
        AND b.estado_operativo = 'DADO_DE_BAJA'
        AND (${empresaId}::uuid IS NULL OR b.empresa_id = ${empresaId}::uuid)
      ORDER BY b.updated_at DESC
    `) as Array<Record<string, unknown>>;

    const data = rows.map((r) => ({
      id: r.id,
      placaInventario: r.placa_inventario,
      nombre: r.nombre,
      estadoFisico: r.estado_fisico,
      estadoOperativo: r.estado_operativo,
      valorAdquisicion: Number(r.valor_adquisicion),
      sedeActual: { nombre: r.sede_nombre },
      categoria: { nombre: r.cat_nombre },
      updatedAt: r.updated_at,
    }));

    return jsonOk({ data, meta: { total: data.length } }, 200, request, env);
  }

  if (pathname === '/api/v1/bajas/solicitar' && request.method === 'POST') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);

    const body = await parseJsonBody<{ bienId?: string; motivo?: string; conceptoTecnico?: string }>(request);
    if (!body?.bienId) return jsonError('bienId es obligatorio.', 400, request, env, 'VALIDATION_ERROR');

    const rows = (await sql`
      SELECT id, estado_operativo FROM bienes
      WHERE id = ${body.bienId}::uuid
        AND deleted_at IS NULL
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      LIMIT 1
    `) as Array<{ id: string; estado_operativo: string }>;
    const bien = rows[0];
    if (!bien) return jsonError('Bien no encontrado.', 404, request, env);
    if (bien.estado_operativo === 'DADO_DE_BAJA' || bien.estado_operativo === 'EN_PRESTAMO') {
      return jsonError('No es posible solicitar baja en el estado actual del bien.', 400, request, env);
    }

    await sql`
      UPDATE bienes SET estado_operativo = 'EN_PROCESO_BAJA'
      WHERE id = ${body.bienId}::uuid
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
    `;
    await writeAuditLog(sql, {
      empresaId: auth.empresaId,
      tablaAfectada: 'bienes',
      registroId: body.bienId,
      accion: 'UPDATE',
      usuarioId: auth.isMasterKey ? null : auth.userId,
      ipAddress: getClientIp(request),
      datosAnteriores: { estadoOperativo: bien.estado_operativo },
      datosNuevos: { estadoOperativo: 'EN_PROCESO_BAJA', motivo: body.motivo ?? body.conceptoTecnico ?? 'Solicitud técnica' },
    });

    return jsonOk({ message: 'Solicitud de baja registrada.' }, 201, request, env);
  }

  const aprobarMatch =
    pathname.match(/^\/api\/v1\/bajas\/([0-9a-fA-F-]+)\/aprobar$/) ??
    pathname.match(/^\/api\/v1\/bajas\/aprobar\/([0-9a-fA-F-]+)$/);
  if (aprobarMatch && request.method === 'POST') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
    if (auth.isMasterKey) return jsonError('Use un usuario autenticado para aprobar actas de baja.', 400, request, env);

    const bienId = aprobarMatch[1] ?? '';
    const body = await parseJsonBody<{ numeroResolucion?: string; dictamenComite?: string; observaciones?: string }>(request);

    const rows = (await sql`
      SELECT id, placa_inventario, estado_operativo, estado_fisico FROM bienes
      WHERE id = ${bienId}::uuid
        AND deleted_at IS NULL
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      LIMIT 1
    `) as Array<{ id: string; placa_inventario: string; estado_operativo: string; estado_fisico: string }>;
    const bien = rows[0];
    if (!bien) return jsonError('Bien no encontrado.', 404, request, env);
    if (bien.estado_operativo === 'DADO_DE_BAJA') return jsonError('El bien ya fue dado de baja.', 400, request, env);

    const year = new Date().getUTCFullYear();
    const countRows = (await sql`SELECT COUNT(*)::int AS total FROM movimientos WHERE tipo_movimiento = 'BAJA'`) as Array<{ total: number }>;
    const numeroActa = `ACTA-BAJA-${year}-${String((countRows[0]?.total ?? 0) + 1).padStart(4, '0')}`;
    const hash = await sha256Hex(`${numeroActa}|${bienId}|${body?.numeroResolucion ?? 'RES-COMITE'}|${new Date().toISOString()}`);

    await sql`
      UPDATE bienes SET estado_operativo = 'DADO_DE_BAJA', cuentadante_actual_id = NULL
      WHERE id = ${bienId}::uuid
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
    `;
    const movRows = (await sql`
      INSERT INTO movimientos (empresa_id, numero_acta, tipo_movimiento, usuario_entrega_id, observaciones, hash_integridad)
      VALUES (${auth.empresaId}::uuid, ${numeroActa}, 'BAJA', ${auth.userId}::uuid, ${body?.dictamenComite ?? body?.observaciones ?? 'Baja aprobada por Comité'}, ${hash})
      RETURNING id
    `) as Array<{ id: string }>;

    if (movRows[0]?.id) {
      await sql`
        INSERT INTO movimiento_detalles (movimiento_id, bien_id, cantidad, estado_fisico_momento, observacion_individual)
        VALUES (${movRows[0].id}::uuid, ${bienId}::uuid, 1, ${bien.estado_fisico}, ${body?.numeroResolucion ?? 'Baja definitiva'})
      `;
    }

    await writeAuditLog(sql, {
      empresaId: auth.empresaId,
      tablaAfectada: 'bienes',
      registroId: bienId,
      accion: 'UPDATE',
      usuarioId: auth.userId,
      ipAddress: getClientIp(request),
      datosAnteriores: { estadoOperativo: bien.estado_operativo },
      datosNuevos: { estadoOperativo: 'DADO_DE_BAJA', numeroActa, hashIntegridad: hash },
    });

    return jsonOk({ message: 'Baja definitiva aprobada.', numeroActa, hashIntegridad: hash }, 200, request, env);
  }

  const rechazarMatch = pathname.match(/^\/api\/v1\/bajas\/([0-9a-fA-F-]+)\/rechazar$/);
  if (rechazarMatch && request.method === 'POST') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);

    const bienId = rechazarMatch[1] ?? '';
    const rows = (await sql`
      SELECT id, cuentadante_actual_id FROM bienes
      WHERE id = ${bienId}::uuid
        AND deleted_at IS NULL
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      LIMIT 1
    `) as Array<{ id: string; cuentadante_actual_id: string | null }>;
    const bien = rows[0];
    if (!bien) return jsonError('Bien no encontrado.', 404, request, env);

    const nuevoEstado = bien.cuentadante_actual_id ? 'ASIGNADO' : 'DISPONIBLE';
    await sql`
      UPDATE bienes SET estado_operativo = ${nuevoEstado}
      WHERE id = ${bienId}::uuid
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
    `;
    await writeAuditLog(sql, {
      empresaId: auth.empresaId,
      tablaAfectada: 'bienes',
      registroId: bienId,
      accion: 'UPDATE',
      usuarioId: auth.isMasterKey ? null : auth.userId,
      ipAddress: getClientIp(request),
      datosAnteriores: { estadoOperativo: 'EN_PROCESO_BAJA' },
      datosNuevos: { estadoOperativo: nuevoEstado },
    });
    return jsonOk({ message: 'Solicitud de baja rechazada.' }, 200, request, env);
  }

  return null;
}
