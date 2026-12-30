import { sha256Hex } from '../lib/crypto';
import { getSql, writeAuditLog } from '../lib/db';
import { authenticateRequest, buildCorsHeaders, getClientIp, jsonError, jsonOk, parseJsonBody } from '../lib/http';
import { buildOfficialPdf } from '../lib/pdf';
import type { EstadoFisico, WorkerEnv } from '../types';

interface MovimientoRow {
  id: string;
  numero_acta: string;
  tipo_movimiento: string;
  sede_origen_id: string | null;
  sede_destino_id: string | null;
  usuario_entrega_id: string;
  usuario_recibe_id: string | null;
  externo_nombre: string | null;
  externo_documento: string | null;
  externo_telefono: string | null;
  evento_motivo: string | null;
  fecha_limite_devolucion: string | null;
  fecha_devolucion_real: string | null;
  observaciones: string | null;
  acta_pdf_url: string | null;
  firmado_digitalmente: boolean;
  hash_integridad: string;
  created_at: string;
  sede_origen_nombre?: string | null;
  sede_destino_nombre?: string | null;
  entrega_nombre?: string;
  recibe_nombre?: string | null;
}

export async function handleMovimientosRoutes(
  request: Request,
  env: WorkerEnv,
  pathname: string,
  url: URL,
): Promise<Response | null> {
  const sql = getSql(env);

  // Semáforo de préstamos culturales (24 horas)
  if (pathname === '/api/v1/movimientos/prestamos/semaforo' && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA', 'AUDITOR']);
    if (errorResponse) return errorResponse;
    const empresaId = auth?.empresaId ?? null;

    const prestamos = (await sql`
      SELECT
        m.*,
        u.nombre_completo AS recibe_nombre,
        s.nombre AS sede_destino_nombre
      FROM movimientos m
      LEFT JOIN usuarios u ON u.id = m.usuario_recibe_id
      LEFT JOIN sedes s ON s.id = m.sede_destino_id
      WHERE m.tipo_movimiento = 'PRESTAMO'
        AND m.fecha_devolucion_real IS NULL
        AND (${empresaId}::uuid IS NULL OR m.empresa_id = ${empresaId}::uuid)
      ORDER BY m.fecha_limite_devolucion ASC NULLS LAST
    `) as MovimientoRow[];

    const now = Date.now();
    let verde = 0;
    let amarillo = 0;
    let rojo = 0;

    const items = await Promise.all(
      prestamos.map(async (p) => {
        const detalles = (await sql`
          SELECT md.id, b.placa_inventario, b.nombre, b.estado_operativo
          FROM movimiento_detalles md
          JOIN bienes b ON b.id = md.bien_id
          WHERE md.movimiento_id = ${p.id}::uuid
        `) as Array<{ id: string; placa_inventario: string; nombre: string; estado_operativo: string }>;

        const limitMs = p.fecha_limite_devolucion ? new Date(p.fecha_limite_devolucion).getTime() : now + 48 * 3600 * 1000;
        const horasRestantes = (limitMs - now) / (1000 * 60 * 60);
        let semaforo: 'VERDE' | 'AMARILLO' | 'ROJO' = 'VERDE';
        if (horasRestantes < 0) {
          semaforo = 'ROJO';
          rojo += 1;
        } else if (horasRestantes <= 24) {
          semaforo = 'AMARILLO';
          amarillo += 1;
        } else {
          verde += 1;
        }

        return {
          movimientoId: p.id,
          numeroActa: p.numero_acta,
          solicitante: p.externo_nombre ?? p.recibe_nombre ?? 'Tercero Cultural',
          documento: p.externo_documento ?? 'N/A',
          eventoMotivo: p.evento_motivo ?? 'Evento Cultural',
          fechaLimiteDevolucion: p.fecha_limite_devolucion,
          horasRestantes: Math.round(horasRestantes * 10) / 10,
          semaforo,
          bienes: detalles.map((d) => ({
            placa: d.placa_inventario,
            nombre: d.nombre,
            estado: d.estado_operativo,
          })),
        };
      }),
    );

    return jsonOk(
      {
        resumen: {
          totalActivos: items.length,
          verde,
          amarillo,
          rojo,
        },
        prestamos: items,
      },
      200,
      request,
      env,
    );
  }

  // Traslado masivo
  if (pathname === '/api/v1/movimientos/traslado' && request.method === 'POST') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
    if (auth.isMasterKey) return jsonError('Use un usuario de almacén autenticado para firmar actas.', 400, request, env);

    const body = await parseJsonBody<{
      bienesIds?: string[];
      sedeDestinoId?: string;
      usuarioRecibeId?: string | null;
      observaciones?: string;
    }>(request);

    const bienesIds = Array.isArray(body?.bienesIds) ? body.bienesIds : [];
    if (bienesIds.length === 0 || !body?.sedeDestinoId) {
      return jsonError('Debe seleccionar bienes y una sede destino.', 400, request, env, 'VALIDATION_ERROR');
    }

    const sedeDestRows = (await sql`
      SELECT id FROM sedes
      WHERE id = ${body.sedeDestinoId}::uuid
        AND deleted_at IS NULL
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      LIMIT 1
    `) as Array<{ id: string }>;
    if (!sedeDestRows[0]) {
      return jsonError('Sede destino no válida para esta entidad.', 400, request, env, 'VALIDATION_ERROR');
    }

    const year = new Date().getUTCFullYear();
    const countRows = (await sql`
      SELECT COUNT(*)::int AS total FROM movimientos WHERE tipo_movimiento = 'TRASLADO'
    `) as Array<{ total: number }>;
    const numeroActa = `ACTA-TRAS-${year}-${String((countRows[0]?.total ?? 0) + 1).padStart(4, '0')}`;
    const hash = await sha256Hex(`${numeroActa}|${body.sedeDestinoId}|${bienesIds.join(',')}|${new Date().toISOString()}`);

    const movRows = (await sql`
      INSERT INTO movimientos (
        empresa_id, numero_acta, tipo_movimiento, sede_destino_id, usuario_entrega_id, usuario_recibe_id, observaciones, hash_integridad
      ) VALUES (
        ${auth.empresaId}::uuid, ${numeroActa}, 'TRASLADO', ${body.sedeDestinoId}::uuid, ${auth.userId}::uuid,
        ${body.usuarioRecibeId || null}::uuid, ${body.observaciones ?? 'Traslado institucional de activos'}, ${hash}
      )
      RETURNING *
    `) as MovimientoRow[];
    const mov = movRows[0];
    if (!mov) return jsonError('Error creando acta de traslado.', 500, request, env);

    const ip = getClientIp(request);
    for (const bienId of bienesIds) {
      const bRows = (await sql`
        SELECT id, estado_fisico, sede_actual_id, cuentadante_actual_id FROM bienes
        WHERE id = ${bienId}::uuid
          AND deleted_at IS NULL
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
        LIMIT 1
      `) as Array<{ id: string; estado_fisico: EstadoFisico; sede_actual_id: string; cuentadante_actual_id: string | null }>;
      const bien = bRows[0];
      if (!bien) continue;

      const nuevoEstado = body.usuarioRecibeId ? 'ASIGNADO' : 'DISPONIBLE';
      await sql`
        UPDATE bienes
        SET sede_actual_id = ${body.sedeDestinoId}::uuid,
            cuentadante_actual_id = ${body.usuarioRecibeId || null}::uuid,
            estado_operativo = ${nuevoEstado}
        WHERE id = ${bienId}::uuid
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      `;
      await sql`
        INSERT INTO movimiento_detalles (movimiento_id, bien_id, cantidad, estado_fisico_momento, observacion_individual)
        VALUES (${mov.id}::uuid, ${bienId}::uuid, 1, ${bien.estado_fisico}, ${body.observaciones ?? 'Traslado ejecutado'})
      `;
      await writeAuditLog(sql, {
        empresaId: auth.empresaId,
        tablaAfectada: 'bienes',
        registroId: bienId,
        accion: 'UPDATE',
        usuarioId: auth.userId,
        ipAddress: ip,
        datosAnteriores: { sedeActualId: bien.sede_actual_id, cuentadanteActualId: bien.cuentadante_actual_id },
        datosNuevos: { sedeActualId: body.sedeDestinoId, cuentadanteActualId: body.usuarioRecibeId ?? null, numeroActa },
      });
    }

    return jsonOk({ movimiento: mov, numeroActa, hashIntegridad: hash }, 201, request, env);
  }

  // Registro de préstamo cultural temporal
  if (pathname === '/api/v1/movimientos/prestamo' && request.method === 'POST') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
    if (auth.isMasterKey) return jsonError('Use un usuario de almacén autenticado para emitir préstamos.', 400, request, env);

    const body = await parseJsonBody<{
      bienesIds?: string[];
      externoNombre?: string;
      externoDocumento?: string;
      externoTelefono?: string;
      usuarioRecibeId?: string;
      eventoMotivo?: string;
      fechaLimiteDevolucion?: string;
      observaciones?: string;
    }>(request);

    const bienesIds = Array.isArray(body?.bienesIds) ? body.bienesIds : [];
    if (bienesIds.length === 0 || !body?.fechaLimiteDevolucion || !body?.eventoMotivo) {
      return jsonError('Bienes, eventoMotivo y fechaLimiteDevolucion son obligatorios.', 400, request, env, 'VALIDATION_ERROR');
    }

    const year = new Date().getUTCFullYear();
    const countRows = (await sql`SELECT COUNT(*)::int AS total FROM movimientos WHERE tipo_movimiento = 'PRESTAMO'`) as Array<{ total: number }>;
    const numeroActa = `ACTA-PRES-${year}-${String((countRows[0]?.total ?? 0) + 1).padStart(4, '0')}`;
    const hash = await sha256Hex(`${numeroActa}|${body.eventoMotivo}|${body.fechaLimiteDevolucion}|${bienesIds.join(',')}`);

    const movRows = (await sql`
      INSERT INTO movimientos (
        empresa_id, numero_acta, tipo_movimiento, usuario_entrega_id, usuario_recibe_id,
        externo_nombre, externo_documento, externo_telefono, evento_motivo,
        fecha_limite_devolucion, observaciones, hash_integridad
      ) VALUES (
        ${auth.empresaId}::uuid, ${numeroActa}, 'PRESTAMO', ${auth.userId}::uuid, ${body.usuarioRecibeId || null}::uuid,
        ${body.externoNombre ?? null}, ${body.externoDocumento ?? null}, ${body.externoTelefono ?? null},
        ${body.eventoMotivo}, ${body.fechaLimiteDevolucion}::timestamptz, ${body.observaciones ?? null}, ${hash}
      )
      RETURNING *
    `) as MovimientoRow[];
    const mov = movRows[0];
    if (!mov) return jsonError('Error creando préstamo.', 500, request, env);

    for (const bienId of bienesIds) {
      const bRows = (await sql`
        SELECT estado_fisico FROM bienes
        WHERE id = ${bienId}::uuid
          AND deleted_at IS NULL
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
        LIMIT 1
      `) as Array<{ estado_fisico: EstadoFisico }>;
      const bien = bRows[0];
      if (!bien) continue;

      await sql`
        UPDATE bienes SET estado_operativo = 'EN_PRESTAMO'
        WHERE id = ${bienId}::uuid
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      `;
      await sql`
        INSERT INTO movimiento_detalles (movimiento_id, bien_id, cantidad, estado_fisico_momento, observacion_individual)
        VALUES (${mov.id}::uuid, ${bienId}::uuid, 1, ${bien.estado_fisico}, ${body.eventoMotivo})
      `;
    }

    return jsonOk({ movimiento: mov, numeroActa, hashIntegridad: hash }, 201, request, env);
  }

  // Retorno físico de préstamo
  const retornoMatch = pathname.match(/^\/api\/v1\/movimientos\/([0-9a-fA-F-]+)\/retorno$/);
  if (retornoMatch && request.method === 'POST') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
    if (auth.isMasterKey) return jsonError('Use un usuario autenticado.', 400, request, env);

    const movId = retornoMatch[1] ?? '';
    const ownMov = (await sql`
      SELECT id FROM movimientos
      WHERE id = ${movId}::uuid
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      LIMIT 1
    `) as Array<{ id: string }>;
    if (!ownMov[0]) return jsonError('Movimiento no encontrado.', 404, request, env);

    const body = await parseJsonBody<{
      items?: Array<{ bienId: string; estadoFisico?: EstadoFisico; observacionIndividual?: string }>;
      observaciones?: string;
    }>(request);

    await sql`
      UPDATE movimientos SET fecha_devolucion_real = NOW()
      WHERE id = ${movId}::uuid
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
    `;
    const year = new Date().getUTCFullYear();
    const countRows = (await sql`SELECT COUNT(*)::int AS total FROM movimientos WHERE tipo_movimiento = 'DEVOLUCION_PRESTAMO'`) as Array<{ total: number }>;
    const numeroActa = `ACTA-DEV-${year}-${String((countRows[0]?.total ?? 0) + 1).padStart(4, '0')}`;
    const hash = await sha256Hex(`${numeroActa}|${movId}|${new Date().toISOString()}`);

    const devRows = (await sql`
      INSERT INTO movimientos (empresa_id, numero_acta, tipo_movimiento, usuario_entrega_id, observaciones, hash_integridad)
      VALUES (${auth.empresaId}::uuid, ${numeroActa}, 'DEVOLUCION_PRESTAMO', ${auth.userId}::uuid, ${body?.observaciones ?? 'Retorno verificado en almacén'}, ${hash})
      RETURNING *
    `) as MovimientoRow[];
    const devMov = devRows[0];

    const detalles = (await sql`SELECT bien_id, estado_fisico_momento FROM movimiento_detalles WHERE movimiento_id = ${movId}::uuid`) as Array<{ bien_id: string; estado_fisico_momento: EstadoFisico }>;
    for (const det of detalles) {
      const override = body?.items?.find((i) => i.bienId === det.bien_id);
      const estadoFisico = override?.estadoFisico ?? det.estado_fisico_momento;
      await sql`UPDATE bienes SET estado_operativo = 'DISPONIBLE', estado_fisico = ${estadoFisico} WHERE id = ${det.bien_id}::uuid`;
      if (devMov) {
        await sql`
          INSERT INTO movimiento_detalles (movimiento_id, bien_id, cantidad, estado_fisico_momento, observacion_individual)
          VALUES (${devMov.id}::uuid, ${det.bien_id}::uuid, 1, ${estadoFisico}, ${override?.observacionIndividual ?? 'Retorno verificado'})
        `;
      }
    }

    return jsonOk({ message: 'Retorno registrado con acta oficial.', numeroActa, hashIntegridad: hash }, 200, request, env);
  }

  // Firma digital de acta
  const firmarMatch = pathname.match(/^\/api\/v1\/movimientos\/([0-9a-fA-F-]+)\/firmar$/);
  if (firmarMatch && request.method === 'POST') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA', 'CUENTADANTE']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
    const id = firmarMatch[1] ?? '';
    const ownMov = (await sql`
      SELECT id FROM movimientos
      WHERE id = ${id}::uuid
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      LIMIT 1
    `) as Array<{ id: string }>;
    if (!ownMov[0]) return jsonError('Movimiento no encontrado.', 404, request, env);

    await sql`
      UPDATE movimientos SET firmado_digitalmente = TRUE
      WHERE id = ${id}::uuid
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
    `;
    await writeAuditLog(sql, {
      empresaId: auth.empresaId,
      tablaAfectada: 'movimientos',
      registroId: id,
      accion: 'UPDATE',
      usuarioId: auth.isMasterKey ? null : auth.userId,
      ipAddress: getClientIp(request),
      datosAnteriores: { firmadoDigitalmente: false },
      datosNuevos: { firmadoDigitalmente: true },
    });
    return jsonOk({ message: 'Acta firmada digitalmente.' }, 200, request, env);
  }

  // Descarga PDF oficial del acta con SHA-256
  const pdfMatch = pathname.match(/^\/api\/v1\/movimientos\/([0-9a-fA-F-]+)\/pdf$/);
  if (pdfMatch && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
    const id = pdfMatch[1] ?? '';
    const rows = (await sql`
      SELECT m.*, sd.nombre AS sede_destino_nombre, ue.nombre_completo AS entrega_nombre, ur.nombre_completo AS recibe_nombre
      FROM movimientos m
      LEFT JOIN sedes sd ON sd.id = m.sede_destino_id
      LEFT JOIN usuarios ue ON ue.id = m.usuario_entrega_id
      LEFT JOIN usuarios ur ON ur.id = m.usuario_recibe_id
      WHERE m.id = ${id}::uuid
        AND (${auth.empresaId}::uuid IS NULL OR m.empresa_id = ${auth.empresaId}::uuid)
      LIMIT 1
    `) as MovimientoRow[];
    const mov = rows[0];
    if (!mov) return jsonError('Movimiento no encontrado.', 404, request, env);

    const detalles = (await sql`
      SELECT md.cantidad, md.estado_fisico_momento, b.placa_inventario, b.nombre
      FROM movimiento_detalles md
      JOIN bienes b ON b.id = md.bien_id
      WHERE md.movimiento_id = ${id}::uuid
    `) as Array<{ cantidad: number; estado_fisico_momento: string; placa_inventario: string; nombre: string }>;

    const lines = [
      `Acta Oficial No: ${mov.numero_acta}`,
      `Tipo de Movimiento: ${mov.tipo_movimiento}`,
      `Fecha Emision UTC: ${mov.created_at}`,
      `Entrega: ${mov.entrega_nombre ?? 'Almacen'}`,
      `Recibe: ${mov.recibe_nombre ?? mov.externo_nombre ?? 'N/A'}`,
      `Sede Destino: ${mov.sede_destino_nombre ?? 'N/A'}`,
      `Observaciones: ${mov.observaciones ?? 'Sin observaciones'}`,
      `Hash SHA-256: ${mov.hash_integridad}`,
      '--- BIENES INVOLUCRADOS ---',
      ...detalles.map((d) => `- [${d.placa_inventario}] ${d.nombre} (Cant: ${d.cantidad}, Estado: ${d.estado_fisico_momento})`),
    ];

    const pdf = buildOfficialPdf('SECRETARIA DE CULTURA - ACTA OFICIAL', lines);
    return new Response(pdf, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${mov.numero_acta}.pdf"`,
        ...buildCorsHeaders(request, env),
      },
    });
  }

  // Listado general de movimientos
  if (pathname === '/api/v1/movimientos' && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env);
    if (errorResponse) return errorResponse;
    const empresaId = auth?.empresaId ?? null;
    const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit') ?? 50)));
    const rows = (await sql`
      SELECT
        m.*,
        so.nombre AS sede_origen_nombre,
        sd.nombre AS sede_destino_nombre,
        ue.nombre_completo AS entrega_nombre,
        ur.nombre_completo AS recibe_nombre
      FROM movimientos m
      LEFT JOIN sedes so ON so.id = m.sede_origen_id
      LEFT JOIN sedes sd ON sd.id = m.sede_destino_id
      LEFT JOIN usuarios ue ON ue.id = m.usuario_entrega_id
      LEFT JOIN usuarios ur ON ur.id = m.usuario_recibe_id
      WHERE (${empresaId}::uuid IS NULL OR m.empresa_id = ${empresaId}::uuid)
      ORDER BY m.created_at DESC
      LIMIT ${limit}
    `) as MovimientoRow[];

    const data = rows.map((m) => ({
      id: m.id,
      numeroActa: m.numero_acta,
      tipoMovimiento: m.tipo_movimiento,
      sedeOrigen: m.sede_origen_nombre ? { id: m.sede_origen_id, nombre: m.sede_origen_nombre } : null,
      sedeDestino: m.sede_destino_nombre ? { id: m.sede_destino_id, nombre: m.sede_destino_nombre } : null,
      usuarioEntrega: { id: m.usuario_entrega_id, nombreCompleto: m.entrega_nombre ?? '' },
      usuarioRecibe: m.usuario_recibe_id ? { id: m.usuario_recibe_id, nombreCompleto: m.recibe_nombre ?? '' } : null,
      externoNombre: m.externo_nombre,
      eventoMotivo: m.evento_motivo,
      fechaLimiteDevolucion: m.fecha_limite_devolucion,
      fechaDevolucionReal: m.fecha_devolucion_real,
      observaciones: m.observaciones,
      firmadoDigitalmente: m.firmado_digitalmente,
      hashIntegridad: m.hash_integridad,
      createdAt: m.created_at,
    }));

    return jsonOk({ data, meta: { total: data.length } }, 200, request, env);
  }

  // Detalle de movimiento
  const movMatch = pathname.match(/^\/api\/v1\/movimientos\/([0-9a-fA-F-]+)$/);
  if (movMatch && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
    const id = movMatch[1] ?? '';
    const rows = (await sql`
      SELECT * FROM movimientos
      WHERE id = ${id}::uuid
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      LIMIT 1
    `) as MovimientoRow[];
    const mov = rows[0];
    if (!mov) return jsonError('Movimiento no encontrado.', 404, request, env);

    const detalles = (await sql`
      SELECT md.*, b.placa_inventario, b.nombre
      FROM movimiento_detalles md
      JOIN bienes b ON b.id = md.bien_id
      WHERE md.movimiento_id = ${id}::uuid
    `) as Array<Record<string, unknown>>;

    return jsonOk(
      {
        ...mov,
        numeroActa: mov.numero_acta,
        tipoMovimiento: mov.tipo_movimiento,
        hashIntegridad: mov.hash_integridad,
        detalles: detalles.map((d) => ({
          id: d.id,
          bienId: d.bien_id,
          cantidad: d.cantidad,
          estadoFisicoMomento: d.estado_fisico_momento,
          bien: { placaInventario: d.placa_inventario, nombre: d.nombre },
        })),
      },
      200,
      request,
      env,
    );
  }

  return null;
}
