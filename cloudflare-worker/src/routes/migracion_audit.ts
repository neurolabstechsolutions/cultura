import { getSql, writeAuditLog } from '../lib/db';
import { authenticateRequest, buildCorsHeaders, extractFormFile, getClientIp, jsonError, jsonOk, parseJsonBody } from '../lib/http';
import type { WorkerEnv } from '../types';

export async function handleAuditAndMigrationRoutes(
  request: Request,
  env: WorkerEnv,
  pathname: string,
  url: URL,
): Promise<Response | null> {
  const sql = getSql(env);

  // Auditoría inmutable
  if (pathname === '/api/v1/audit-logs' && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'AUDITOR']);
    if (errorResponse) return errorResponse;
    const empresaId = auth?.empresaId ?? null;

    const tabla = (url.searchParams.get('tablaAfectada') ?? '').trim();
    const page = Math.max(1, Number(url.searchParams.get('page') ?? 1));
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') ?? 20)));
    const offset = (page - 1) * limit;

    const [rawRows, rawCountRows] = await Promise.all([
      sql`
        SELECT a.*, u.nombre_completo AS usuario_nombre, u.email AS usuario_email, u.rol AS usuario_rol
        FROM audit_logs a
        LEFT JOIN usuarios u ON u.id = a.usuario_id
        WHERE (${tabla} = '' OR a.tabla_afectada = ${tabla})
          AND (${empresaId}::uuid IS NULL OR a.empresa_id = ${empresaId}::uuid)
        ORDER BY a.created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `,
      sql`
        SELECT COUNT(*)::int AS total
        FROM audit_logs
        WHERE (${tabla} = '' OR tabla_afectada = ${tabla})
          AND (${empresaId}::uuid IS NULL OR empresa_id = ${empresaId}::uuid)
      `,
    ]);
    const rows = rawRows as Array<Record<string, unknown>>;
    const countRows = rawCountRows as Array<{ total: number }>;

    const total = countRows[0]?.total ?? 0;
    return jsonOk(
      {
        data: rows.map((r) => ({
          id: String(r.id),
          tablaAfectada: r.tabla_afectada,
          registroId: r.registro_id,
          accion: r.accion,
          usuarioId: r.usuario_id,
          usuario: r.usuario_nombre
            ? { nombreCompleto: r.usuario_nombre, email: r.usuario_email, rol: r.usuario_rol }
            : null,
          ipAddress: r.ip_address,
          datosAnteriores: r.datos_anteriores,
          datosNuevos: r.datos_nuevos,
          createdAt: r.created_at,
        })),
        meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
      },
      200,
      request,
      env,
    );
  }

  // Plantilla CSV oficial para migración
  if (pathname === '/api/v1/migracion/plantilla' && request.method === 'GET') {
    const { errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA']);
    if (errorResponse) return errorResponse;

    const csv =
      '\uFEFFnombre,categoriaNombre,sedeCodigo,estadoFisico,valorAdquisicion,fechaAdquisicion,serialFabricante,marca,modelo\r\n' +
      'Piano Vertical Yamaha U1,Instrumentos Musicales de Cuerda,SEDE-CENTRAL,EXCELENTE,18500000,2026-01-15,SN-YM-001,Yamaha,U1\r\n';
    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="Plantilla-Migracion-Cultura.csv"',
        ...buildCorsHeaders(request, env),
      },
    });
  }

  // Validación e importación por lote JSON (compatible con CSV parseado o payload directo)
  if ((pathname === '/api/v1/migracion/validar' || pathname === '/api/v1/migracion/importar') && request.method === 'POST') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);

    const isImport = pathname.endsWith('/importar');
    const contentType = request.headers.get('Content-Type') ?? '';
    let filas: Array<Record<string, unknown>> = [];

    if (contentType.includes('application/json')) {
      const body = await parseJsonBody<{ filas?: Array<Record<string, unknown>> }>(request);
      filas = Array.isArray(body?.filas) ? body.filas : [];
    } else if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      const file = extractFormFile(form, 'file');
      if (file && file.name.toLowerCase().endsWith('.csv')) {
        const text = await file.text();
        const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length > 1) {
          const headers = (lines[0] ?? '').split(',').map((h) => h.trim());
          filas = lines.slice(1).map((line) => {
            const cols = line.split(',').map((c) => c.trim());
            const obj: Record<string, unknown> = {};
            headers.forEach((h, idx) => {
              obj[h] = cols[idx] ?? '';
            });
            return obj;
          });
        }
      } else {
        return jsonError(
          'Suba un archivo .csv UTF-8 o envíe JSON { filas: [...] } al Worker.',
          400,
          request,
          env,
          'VALIDATION_ERROR',
        );
      }
    }

    const sedes = (await sql`
      SELECT id, codigo
      FROM sedes
      WHERE deleted_at IS NULL
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
    `) as Array<{ id: string; codigo: string }>;
    const categorias = (await sql`
      SELECT id, nombre
      FROM categorias
      WHERE is_active = TRUE
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
    `) as Array<{ id: string; nombre: string }>;
    const sedeMap = new Map(sedes.map((s) => [s.codigo.toUpperCase(), s.id]));
    const catMap = new Map(categorias.map((c) => [c.nombre.toLowerCase(), c.id]));

    const errores: Array<{ fila: number; error: string }> = [];
    const validas: Array<{
      nombre: string;
      categoriaId: string;
      sedeId: string;
      estadoFisico: string;
      valorAdquisicion: number;
      fechaAdquisicion: string;
      serialFabricante: string | null;
      marca: string | null;
      modelo: string | null;
    }> = [];

    filas.forEach((f, idx) => {
      const filaNum = idx + 1;
      const nombre = String(f.nombre ?? '').trim();
      const sedeCodigo = String(f.sedeCodigo ?? '').trim().toUpperCase();
      const catNombre = String(f.categoriaNombre ?? '').trim().toLowerCase();
      const sedeId = sedeMap.get(sedeCodigo);
      const categoriaId = catMap.get(catNombre);
      if (!nombre) {
        errores.push({ fila: filaNum, error: 'Nombre del bien obligatorio.' });
        return;
      }
      if (!sedeId) {
        errores.push({ fila: filaNum, error: `Código de sede inválido: ${sedeCodigo}` });
        return;
      }
      if (!categoriaId) {
        errores.push({ fila: filaNum, error: `Categoría no encontrada: ${String(f.categoriaNombre ?? '')}` });
        return;
      }
      validas.push({
        nombre,
        categoriaId,
        sedeId,
        estadoFisico: String(f.estadoFisico ?? 'BUENO').toUpperCase(),
        valorAdquisicion: Number(f.valorAdquisicion ?? 0),
        fechaAdquisicion: String(f.fechaAdquisicion ?? new Date().toISOString().slice(0, 10)),
        serialFabricante: f.serialFabricante ? String(f.serialFabricante) : null,
        marca: f.marca ? String(f.marca) : null,
        modelo: f.modelo ? String(f.modelo) : null,
      });
    });

    if (!isImport) {
      return jsonOk(
        {
          totalFilas: filas.length,
          validas: validas.length,
          filasValidas: validas.length,
          filasConError: errores.length,
          puedeImportar: errores.length === 0 && validas.length > 0,
          errores,
        },
        200,
        request,
        env,
      );
    }

    if (errores.length > 0) {
      return jsonError(`Corrija ${errores.length} fila(s) con error antes de importar.`, 400, request, env, 'VALIDATION_ERROR');
    }

    const year = new Date().getUTCFullYear();
    const prefix = `SEC-CULT-${year}-`;
    const countRows = (await sql`SELECT COUNT(*)::int AS total FROM bienes WHERE placa_inventario LIKE ${prefix + '%'}`) as Array<{ total: number }>;
    let seq = countRows[0]?.total ?? 0;
    const placasCreadas: string[] = [];

    for (const item of validas) {
      seq += 1;
      const placa = `${prefix}${String(seq).padStart(5, '0')}`;
      const inserted = (await sql`
        INSERT INTO bienes (
          empresa_id, placa_inventario, serial_fabricante, nombre, marca, modelo,
          categoria_id, sede_actual_id, estado_fisico, estado_operativo,
          valor_adquisicion, fecha_adquisicion
        ) VALUES (
          ${auth.empresaId}::uuid, ${placa}, ${item.serialFabricante}, ${item.nombre}, ${item.marca}, ${item.modelo},
          ${item.categoriaId}::uuid, ${item.sedeId}::uuid, ${item.estadoFisico}, 'DISPONIBLE',
          ${item.valorAdquisicion}, ${item.fechaAdquisicion}::date
        )
        RETURNING id
      `) as Array<{ id: string }>;

      placasCreadas.push(placa);
      if (inserted[0]?.id) {
        await writeAuditLog(sql, {
          empresaId: auth.empresaId,
          tablaAfectada: 'bienes',
          registroId: inserted[0].id,
          accion: 'INSERT',
          usuarioId: auth.isMasterKey ? null : auth.userId,
          ipAddress: getClientIp(request),
          datosAnteriores: null,
          datosNuevos: { placaInventario: placa, nombre: item.nombre, migracionMasiva: true },
        });
      }
    }

    return jsonOk(
      {
        message: `${placasCreadas.length} bien(es) importados correctamente en Neon.`,
        totalImportados: placasCreadas.length,
        placasCreadas,
      },
      201,
      request,
      env,
    );
  }

  return null;
}
