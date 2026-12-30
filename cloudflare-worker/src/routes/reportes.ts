import { getSql } from '../lib/db';
import { authenticateRequest, buildCorsHeaders, jsonError, jsonOk } from '../lib/http';
import type { WorkerEnv } from '../types';

function toExcelCsvResponse(filename: string, headers: string[], rows: Array<Array<string | number>>, request: Request, env: WorkerEnv): Response {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvLines = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))];
  const bom = '\uFEFF';
  return new Response(bom + csvLines.join('\r\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      ...buildCorsHeaders(request, env),
    },
  });
}

function calcDepreciacionLineal(valorAdq: number, valorResidual: number, vidaUtilMeses: number, fechaAdq: string, tipoBien: string) {
  if (tipoBien === 'CULTURAL' || vidaUtilMeses <= 0) {
    return { mesesTranscurridos: 0, depreciacionAcumulada: 0, valorNetoLibros: valorAdq };
  }
  const adq = new Date(fechaAdq);
  const now = new Date();
  const months = Math.max(
    0,
    (now.getUTCFullYear() - adq.getUTCFullYear()) * 12 + (now.getUTCMonth() - adq.getUTCMonth()),
  );
  const effectiveMonths = Math.min(months, vidaUtilMeses);
  const baseDepreciable = Math.max(0, valorAdq - valorResidual);
  const depMensual = baseDepreciable / vidaUtilMeses;
  const depreciacionAcumulada = Math.round(depMensual * effectiveMonths * 100) / 100;
  const valorNetoLibros = Math.round(Math.max(valorResidual, valorAdq - depreciacionAcumulada) * 100) / 100;
  return { mesesTranscurridos: effectiveMonths, depreciacionAcumulada, valorNetoLibros };
}

export async function handleReportesRoutes(
  request: Request,
  env: WorkerEnv,
  pathname: string,
  url: URL,
): Promise<Response | null> {
  const sql = getSql(env);

  if (pathname === '/api/v1/reportes/inventario-general' && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA', 'AUDITOR']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);

    const sedeId = (url.searchParams.get('sedeId') ?? '').trim();
    const categoriaId = (url.searchParams.get('categoriaId') ?? '').trim();
    const formato = (url.searchParams.get('formato') ?? 'json').trim();

    const rows = (await sql`
      SELECT
        b.*,
        c.nombre AS cat_nombre, c.tipo_bien AS cat_tipo_bien, c.vida_util_meses AS cat_vida_util_meses,
        s.nombre AS sede_nombre,
        u.nombre_completo AS cuentadante_nombre
      FROM bienes b
      JOIN categorias c ON c.id = b.categoria_id
      JOIN sedes s ON s.id = b.sede_actual_id
      LEFT JOIN usuarios u ON u.id = b.cuentadante_actual_id
      WHERE b.deleted_at IS NULL
        AND (${auth.empresaId}::uuid IS NULL OR b.empresa_id = ${auth.empresaId}::uuid)
        AND (${sedeId} = '' OR b.sede_actual_id::text = ${sedeId})
        AND (${categoriaId} = '' OR b.categoria_id::text = ${categoriaId})
      ORDER BY b.placa_inventario ASC
    `) as Array<Record<string, unknown>>;

    let totalValorAdquisicion = 0;
    let totalDepreciacionAcumulada = 0;
    let totalValorNetoLibros = 0;

    const data = rows.map((r) => {
      const valorAdq = Number(r.valor_adquisicion);
      const valorRes = Number(r.valor_residual);
      const vida = Number(r.cat_vida_util_meses);
      const tipo = String(r.cat_tipo_bien);
      const dep = calcDepreciacionLineal(valorAdq, valorRes, vida, String(r.fecha_adquisicion), tipo);
      totalValorAdquisicion += valorAdq;
      totalDepreciacionAcumulada += dep.depreciacionAcumulada;
      totalValorNetoLibros += dep.valorNetoLibros;

      return {
        id: r.id,
        placaInventario: r.placa_inventario,
        nombre: r.nombre,
        tipoBien: tipo,
        categoria: r.cat_nombre,
        sede: r.sede_nombre,
        cuentadante: r.cuentadante_nombre ?? 'Sin asignar',
        estadoOperativo: r.estado_operativo,
        estadoFisico: r.estado_fisico,
        fechaAdquisicion: r.fecha_adquisicion,
        valorAdquisicion: valorAdq,
        depreciacionAcumulada: dep.depreciacionAcumulada,
        valorNetoLibros: dep.valorNetoLibros,
      };
    });

    if (formato === 'excel') {
      return toExcelCsvResponse(
        `Inventario-General-${new Date().toISOString().slice(0, 10)}.csv`,
        ['Placa', 'Nombre', 'Tipo', 'Categoria', 'Sede', 'Cuentadante', 'Estado', 'Valor Adquisicion', 'Depreciacion', 'Saldo Netos'],
        data.map((d) => [d.placaInventario as string, d.nombre as string, d.tipoBien, d.categoria as string, d.sede as string, d.cuentadante as string, d.estadoOperativo as string, d.valorAdquisicion, d.depreciacionAcumulada, d.valorNetoLibros]),
        request,
        env,
      );
    }

    return jsonOk(
      {
        data,
        meta: {
          totalRegistros: data.length,
          resumenFinanciero: {
            totalValorAdquisicion: Math.round(totalValorAdquisicion * 100) / 100,
            totalDepreciacionAcumulada: Math.round(totalDepreciacionAcumulada * 100) / 100,
            totalValorNetoLibros: Math.round(totalValorNetoLibros * 100) / 100,
          },
        },
      },
      200,
      request,
      env,
    );
  }

  if (pathname === '/api/v1/reportes/depreciacion' && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA', 'AUDITOR']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
    const formato = (url.searchParams.get('formato') ?? 'json').trim();

    const rows = (await sql`
      SELECT b.*, c.nombre AS cat_nombre, c.tipo_bien AS cat_tipo_bien, c.vida_util_meses AS cat_vida_util_meses, s.nombre AS sede_nombre
      FROM bienes b
      JOIN categorias c ON c.id = b.categoria_id
      JOIN sedes s ON s.id = b.sede_actual_id
      WHERE b.deleted_at IS NULL
        AND (${auth.empresaId}::uuid IS NULL OR b.empresa_id = ${auth.empresaId}::uuid)
        AND c.tipo_bien = 'DEVOLUTIVO'
      ORDER BY b.placa_inventario ASC
    `) as Array<Record<string, unknown>>;

    const data = rows.map((r) => {
      const valorAdq = Number(r.valor_adquisicion);
      const valorRes = Number(r.valor_residual);
      const vida = Number(r.cat_vida_util_meses);
      const dep = calcDepreciacionLineal(valorAdq, valorRes, vida, String(r.fecha_adquisicion), 'DEVOLUTIVO');
      return {
        id: r.id,
        placaInventario: r.placa_inventario,
        nombre: r.nombre,
        categoria: r.cat_nombre,
        sede: r.sede_nombre,
        vidaUtilMeses: vida,
        mesesTranscurridos: dep.mesesTranscurridos,
        valorAdquisicion: valorAdq,
        depreciacionAcumulada: dep.depreciacionAcumulada,
        valorNetoLibros: dep.valorNetoLibros,
      };
    });

    if (formato === 'excel') {
      return toExcelCsvResponse(
        `Depreciacion-Contable-${new Date().toISOString().slice(0, 10)}.csv`,
        ['Placa', 'Nombre', 'Categoria', 'Vida Util (Meses)', 'Meses Transcurridos', 'Valor Adquisicion', 'Depreciacion Acumulada', 'Valor Neto'],
        data.map((d) => [d.placaInventario as string, d.nombre as string, d.categoria as string, d.vidaUtilMeses, d.mesesTranscurridos, d.valorAdquisicion, d.depreciacionAcumulada, d.valorNetoLibros]),
        request,
        env,
      );
    }

    return jsonOk({ data, meta: { totalRegistros: data.length } }, 200, request, env);
  }

  if (pathname === '/api/v1/reportes/patrimonio-cultural' && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
    const formato = (url.searchParams.get('formato') ?? 'json').trim();

    const rows = (await sql`
      SELECT b.*, c.nombre AS cat_nombre, s.nombre AS sede_nombre
      FROM bienes b
      JOIN categorias c ON c.id = b.categoria_id
      JOIN sedes s ON s.id = b.sede_actual_id
      WHERE b.deleted_at IS NULL
        AND (${auth.empresaId}::uuid IS NULL OR b.empresa_id = ${auth.empresaId}::uuid)
        AND c.tipo_bien = 'CULTURAL'
      ORDER BY b.placa_inventario ASC
    `) as Array<Record<string, unknown>>;

    let avaluoTotalPatrimonio = 0;
    const data = rows.map((r) => {
      const ficha = (r.ficha_cultural as Record<string, unknown> | null) ?? {};
      const avaluo = Number(ficha.avaluoHistorico ?? r.valor_adquisicion ?? 0);
      avaluoTotalPatrimonio += avaluo;
      return {
        id: r.id,
        placaInventario: r.placa_inventario,
        nombre: r.nombre,
        categoria: r.cat_nombre,
        sede: r.sede_nombre,
        estadoFisico: r.estado_fisico,
        fichaCultural: ficha,
        avaluoHistorico: avaluo,
      };
    });

    if (formato === 'excel') {
      return toExcelCsvResponse(
        `Censo-Patrimonio-Cultural-${new Date().toISOString().slice(0, 10)}.csv`,
        ['Placa', 'Obra/Pieza', 'Categoria', 'Sede', 'Estado Fisico', 'Avaluo Historico'],
        data.map((d) => [d.placaInventario as string, d.nombre as string, d.categoria as string, d.sede as string, d.estadoFisico as string, d.avaluoHistorico]),
        request,
        env,
      );
    }

    return jsonOk(
      {
        data,
        meta: {
          totalPiezasPatrimoniales: data.length,
          avaluoTotalPatrimonio: Math.round(avaluoTotalPatrimonio * 100) / 100,
        },
      },
      200,
      request,
      env,
    );
  }

  const kardexMatch = pathname.match(/^\/api\/v1\/reportes\/kardex\/([0-9a-fA-F-]+)$/);
  if (kardexMatch && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
    const bienId = kardexMatch[1] ?? '';

    const movimientos = (await sql`
      SELECT
        m.id, m.numero_acta, m.tipo_movimiento, m.observaciones, m.hash_integridad, m.created_at,
        md.cantidad, md.estado_fisico_momento, md.observacion_individual,
        sd.nombre AS sede_destino_nombre,
        ue.nombre_completo AS entrega_nombre,
        ur.nombre_completo AS recibe_nombre
      FROM movimiento_detalles md
      JOIN movimientos m ON m.id = md.movimiento_id
      JOIN bienes b ON b.id = md.bien_id
      LEFT JOIN sedes sd ON sd.id = m.sede_destino_id
      LEFT JOIN usuarios ue ON ue.id = m.usuario_entrega_id
      LEFT JOIN usuarios ur ON ur.id = m.usuario_recibe_id
      WHERE md.bien_id = ${bienId}::uuid
        AND (${auth.empresaId}::uuid IS NULL OR b.empresa_id = ${auth.empresaId}::uuid)
      ORDER BY m.created_at DESC
    `) as Array<Record<string, unknown>>;

    return jsonOk(
      {
        bienId,
        kardex: movimientos.map((m) => ({
          movimientoId: m.id,
          numeroActa: m.numero_acta,
          tipoMovimiento: m.tipo_movimiento,
          fecha: m.created_at,
          sedeDestino: m.sede_destino_nombre,
          entrega: m.entrega_nombre,
          recibe: m.recibe_nombre,
          estadoFisicoMomento: m.estado_fisico_momento,
          observaciones: m.observacion_individual ?? m.observaciones,
          hashIntegridad: m.hash_integridad,
        })),
      },
      200,
      request,
      env,
    );
  }

  return null;
}
