import { getSql, writeAuditLog } from '../lib/db';
import { sha256Hex } from '../lib/crypto';
import { authenticateRequest, buildCorsHeaders, extractFormFile, getClientIp, jsonError, jsonOk, parseJsonBody } from '../lib/http';
import { buildOfficialPdf } from '../lib/pdf';
import type { EstadoFisico, EstadoOperativo, JsonRecord, WorkerEnv } from '../types';

interface BienJoinedRow {
  id: string;
  placa_inventario: string;
  serial_fabricante: string | null;
  nombre: string;
  descripcion: string | null;
  marca: string | null;
  modelo: string | null;
  categoria_id: string;
  sede_actual_id: string;
  cuentadante_actual_id: string | null;
  estado_fisico: EstadoFisico;
  estado_operativo: EstadoOperativo;
  valor_adquisicion: string;
  valor_residual: string;
  fecha_adquisicion: string;
  numero_factura_contrato: string | null;
  proveedor_nombre: string | null;
  ficha_cultural: JsonRecord | null;
  cantidad_stock: number;
  qr_code_url: string | null;
  created_at: string;
  updated_at: string;
  cat_nombre: string;
  cat_tipo_bien: string;
  cat_vida_util_meses: number;
  cat_codigo_contable: string | null;
  sede_nombre: string;
  sede_codigo: string;
  cuentadante_nombre: string | null;
  cuentadante_email: string | null;
  cuentadante_cargo: string | null;
}

function mapBien(row: BienJoinedRow) {
  return {
    id: row.id,
    placaInventario: row.placa_inventario,
    serialFabricante: row.serial_fabricante,
    nombre: row.nombre,
    descripcion: row.descripcion,
    marca: row.marca,
    modelo: row.modelo,
    categoriaId: row.categoria_id,
    categoria: {
      id: row.categoria_id,
      nombre: row.cat_nombre,
      tipoBien: row.cat_tipo_bien,
      vidaUtilMeses: row.cat_vida_util_meses,
      codigoContable: row.cat_codigo_contable,
    },
    sedeActualId: row.sede_actual_id,
    sedeActual: {
      id: row.sede_actual_id,
      nombre: row.sede_nombre,
      codigo: row.sede_codigo,
    },
    cuentadanteActualId: row.cuentadante_actual_id,
    cuentadanteActual: row.cuentadante_actual_id
      ? {
          id: row.cuentadante_actual_id,
          nombreCompleto: row.cuentadante_nombre ?? '',
          email: row.cuentadante_email ?? '',
          cargo: row.cuentadante_cargo,
        }
      : null,
    estadoFisico: row.estado_fisico,
    estadoOperativo: row.estado_operativo,
    valorAdquisicion: Number(row.valor_adquisicion),
    valorResidual: Number(row.valor_residual),
    fechaAdquisicion: row.fecha_adquisicion,
    numeroFacturaContrato: row.numero_factura_contrato,
    proveedorNombre: row.proveedor_nombre,
    fichaCultural: row.ficha_cultural,
    cantidadStock: row.cantidad_stock,
    qrCodeUrl: row.qr_code_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export async function handleBienesRoutes(
  request: Request,
  env: WorkerEnv,
  pathname: string,
  url: URL,
): Promise<Response | null> {
  const sql = getSql(env);

  // Descarga pública de archivo almacenado en Neon (base64)
  const archivoDownloadMatch = pathname.match(/^\/api\/v1\/bienes\/archivos\/([0-9a-fA-F-]+)$/);
  if (archivoDownloadMatch && request.method === 'GET') {
    const archivoId = archivoDownloadMatch[1] ?? '';
    const rows = (await sql`
      SELECT nombre_original, mime_type, contenido_base64
      FROM bien_archivos
      WHERE id = ${archivoId}::uuid
      LIMIT 1
    `) as Array<{ nombre_original: string; mime_type: string; contenido_base64: string | null }>;
    const archivo = rows[0];
    if (!archivo || !archivo.contenido_base64) {
      return jsonError('Archivo no encontrado en Neon.', 404, request, env);
    }
    const bytes = base64ToUint8Array(archivo.contenido_base64);
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': archivo.mime_type,
        'Content-Disposition': `inline; filename="${archivo.nombre_original}"`,
        ...buildCorsHeaders(request, env),
      },
    });
  }

  // Consulta pública por placa o UUID para escaneo QR
  const publicMatch = pathname.match(/^\/api\/v1\/bienes\/publico\/([^/]+)$/);
  if (publicMatch && request.method === 'GET') {
    const key = decodeURIComponent(publicMatch[1] ?? '');
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
    const rows = (await sql`
      SELECT
        b.*,
        c.nombre AS cat_nombre, c.tipo_bien AS cat_tipo_bien, c.vida_util_meses AS cat_vida_util_meses, c.codigo_contable AS cat_codigo_contable,
        s.nombre AS sede_nombre, s.codigo AS sede_codigo,
        u.nombre_completo AS cuentadante_nombre, u.email AS cuentadante_email, u.cargo AS cuentadante_cargo
      FROM bienes b
      JOIN categorias c ON c.id = b.categoria_id
      JOIN sedes s ON s.id = b.sede_actual_id
      LEFT JOIN usuarios u ON u.id = b.cuentadante_actual_id
      WHERE b.deleted_at IS NULL
        AND (${isUuid}::boolean AND b.id::text = ${key} OR LOWER(b.placa_inventario) = LOWER(${key}))
      LIMIT 1
    `) as BienJoinedRow[];
    const row = rows[0];
    if (!row) return jsonError('Activo no encontrado.', 404, request, env);

    const archivos = (await sql`
      SELECT id, tipo_archivo, nombre_original, mime_type, url_storage, created_at
      FROM bien_archivos
      WHERE bien_id = ${row.id}::uuid
      ORDER BY created_at DESC
    `) as Array<Record<string, unknown>>;

    return jsonOk(
      {
        entidad: 'Secretaría de Cultura - República de Colombia',
        verificado: true,
        timestamp: new Date().toISOString(),
        bien: {
          ...mapBien(row),
          sedeActual: {
            id: row.sede_actual_id,
            nombre: row.sede_nombre,
            codigo: row.sede_codigo,
            direccion: null,
          },
          archivos: archivos.map((a) => ({
            id: a.id,
            tipoArchivo: a.tipo_archivo,
            nombreOriginal: a.nombre_original,
            mimeType: a.mime_type,
            urlStorage: a.url_storage,
            createdAt: a.created_at,
          })),
        },
      },
      200,
      request,
      env,
    );
  }

  // Bienes asignados al cuentadante en sesión
  if (pathname === '/api/v1/bienes/mis-bienes' && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);

    const page = Math.max(1, Number(url.searchParams.get('page') ?? 1));
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') ?? 20)));
    const offset = (page - 1) * limit;

    const [rawRows, rawCountRows] = await Promise.all([
      sql`
        SELECT
          b.*,
          c.nombre AS cat_nombre, c.tipo_bien AS cat_tipo_bien, c.vida_util_meses AS cat_vida_util_meses, c.codigo_contable AS cat_codigo_contable,
          s.nombre AS sede_nombre, s.codigo AS sede_codigo,
          u.nombre_completo AS cuentadante_nombre, u.email AS cuentadante_email, u.cargo AS cuentadante_cargo
        FROM bienes b
        JOIN categorias c ON c.id = b.categoria_id
        JOIN sedes s ON s.id = b.sede_actual_id
        LEFT JOIN usuarios u ON u.id = b.cuentadante_actual_id
        WHERE b.deleted_at IS NULL AND b.cuentadante_actual_id = ${auth.userId}::uuid
        ORDER BY b.created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `,
      sql`
        SELECT COUNT(*)::int AS total
        FROM bienes
        WHERE deleted_at IS NULL AND cuentadante_actual_id = ${auth.userId}::uuid
      `,
    ]);
    const rows = rawRows as BienJoinedRow[];
    const countRows = rawCountRows as Array<{ total: number }>;

    const total = countRows[0]?.total ?? 0;
    return jsonOk(
      {
        data: rows.map(mapBien),
        meta: { totalRegistros: total, total, page, limit, totalPages: Math.ceil(total / limit) },
      },
      200,
      request,
      env,
    );
  }

  // Listado de bienes con filtros
  if (pathname === '/api/v1/bienes' && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA', 'AUDITOR']);
    if (errorResponse) return errorResponse;
    const empresaId = auth?.empresaId ?? null;

    const search = (url.searchParams.get('search') ?? '').trim();
    const sedeId = (url.searchParams.get('sedeId') ?? '').trim();
    const categoriaId = (url.searchParams.get('categoriaId') ?? '').trim();
    const estadoOperativo = (url.searchParams.get('estadoOperativo') ?? '').trim();
    const page = Math.max(1, Number(url.searchParams.get('page') ?? 1));
    const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit') ?? 20)));
    const offset = (page - 1) * limit;
    const likePattern = `%${search}%`;

    const [rawRows, rawCountRows] = await Promise.all([
      sql`
        SELECT
          b.*,
          c.nombre AS cat_nombre, c.tipo_bien AS cat_tipo_bien, c.vida_util_meses AS cat_vida_util_meses, c.codigo_contable AS cat_codigo_contable,
          s.nombre AS sede_nombre, s.codigo AS sede_codigo,
          u.nombre_completo AS cuentadante_nombre, u.email AS cuentadante_email, u.cargo AS cuentadante_cargo
        FROM bienes b
        JOIN categorias c ON c.id = b.categoria_id
        JOIN sedes s ON s.id = b.sede_actual_id
        LEFT JOIN usuarios u ON u.id = b.cuentadante_actual_id
        WHERE b.deleted_at IS NULL
          AND (${empresaId}::uuid IS NULL OR b.empresa_id = ${empresaId}::uuid)
          AND (${search} = '' OR b.placa_inventario ILIKE ${likePattern} OR b.nombre ILIKE ${likePattern} OR COALESCE(b.serial_fabricante, '') ILIKE ${likePattern} OR COALESCE(b.marca, '') ILIKE ${likePattern})
          AND (${sedeId} = '' OR b.sede_actual_id::text = ${sedeId})
          AND (${categoriaId} = '' OR b.categoria_id::text = ${categoriaId})
          AND (${estadoOperativo} = '' OR b.estado_operativo = ${estadoOperativo})
        ORDER BY b.created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `,
      sql`
        SELECT COUNT(*)::int AS total
        FROM bienes b
        WHERE b.deleted_at IS NULL
          AND (${empresaId}::uuid IS NULL OR b.empresa_id = ${empresaId}::uuid)
          AND (${search} = '' OR b.placa_inventario ILIKE ${likePattern} OR b.nombre ILIKE ${likePattern} OR COALESCE(b.serial_fabricante, '') ILIKE ${likePattern} OR COALESCE(b.marca, '') ILIKE ${likePattern})
          AND (${sedeId} = '' OR b.sede_actual_id::text = ${sedeId})
          AND (${categoriaId} = '' OR b.categoria_id::text = ${categoriaId})
          AND (${estadoOperativo} = '' OR b.estado_operativo = ${estadoOperativo})
      `,
    ]);
    const rows = rawRows as BienJoinedRow[];
    const countRows = rawCountRows as Array<{ total: number }>;

    const total = countRows[0]?.total ?? 0;
    return jsonOk(
      {
        data: rows.map(mapBien),
        meta: { totalRegistros: total, total, page, limit, totalPages: Math.ceil(total / limit) },
      },
      200,
      request,
      env,
    );
  }

  // Alta de nuevo bien con placa consecutiva automática
  if (pathname === '/api/v1/bienes' && request.method === 'POST') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);

    const body = await parseJsonBody<{
      nombre?: string;
      descripcion?: string;
      serialFabricante?: string;
      marca?: string;
      modelo?: string;
      categoriaId?: string;
      sedeActualId?: string;
      cuentadanteActualId?: string | null;
      estadoFisico?: EstadoFisico;
      valorAdquisicion?: number;
      valorResidual?: number;
      fechaAdquisicion?: string;
      numeroFacturaContrato?: string;
      proveedorNombre?: string;
      fichaCultural?: JsonRecord | null;
      cantidadStock?: number;
    }>(request);

    if (!body?.nombre || !body?.categoriaId || !body?.sedeActualId || !body?.fechaAdquisicion) {
      return jsonError('Nombre, categoriaId, sedeActualId y fechaAdquisicion son obligatorios.', 400, request, env, 'VALIDATION_ERROR');
    }

    const catRows = (await sql`
      SELECT id, tipo_bien FROM categorias
      WHERE id = ${body.categoriaId}::uuid
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid OR empresa_id IS NULL)
      LIMIT 1
    `) as Array<{ id: string; tipo_bien: string }>;
    const categoria = catRows[0];
    if (!categoria) return jsonError('Categoría no válida.', 400, request, env, 'VALIDATION_ERROR');
    if (categoria.tipo_bien === 'CULTURAL' && !body.fichaCultural) {
      return jsonError('Los bienes CULTURALES requieren el objeto fichaCultural.', 400, request, env, 'VALIDATION_ERROR');
    }

    const sedeRows = (await sql`
      SELECT id FROM sedes
      WHERE id = ${body.sedeActualId}::uuid
        AND deleted_at IS NULL
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      LIMIT 1
    `) as Array<{ id: string }>;
    if (!sedeRows[0]) return jsonError('Sede no válida para esta entidad.', 400, request, env, 'VALIDATION_ERROR');

    const year = new Date().getUTCFullYear();
    const prefix = `SEC-CULT-${year}-`;
    const countRows = (await sql`SELECT COUNT(*)::int AS total FROM bienes WHERE placa_inventario LIKE ${prefix + '%'}`) as Array<{ total: number }>;
    const nextNum = (countRows[0]?.total ?? 0) + 1;
    const placa = `${prefix}${String(nextNum).padStart(5, '0')}`;
    const estadoOperativo: EstadoOperativo = body.cuentadanteActualId ? 'ASIGNADO' : 'DISPONIBLE';
    const fichaJson = body.fichaCultural ? JSON.stringify(body.fichaCultural) : null;

    const inserted = (await sql`
      INSERT INTO bienes (
        empresa_id, placa_inventario, serial_fabricante, nombre, descripcion, marca, modelo,
        categoria_id, sede_actual_id, cuentadante_actual_id,
        estado_fisico, estado_operativo, valor_adquisicion, valor_residual,
        fecha_adquisicion, numero_factura_contrato, proveedor_nombre,
        ficha_cultural, cantidad_stock
      ) VALUES (
        ${auth.empresaId}::uuid,
        ${placa},
        ${body.serialFabricante ?? null},
        ${body.nombre.trim()},
        ${body.descripcion ?? null},
        ${body.marca ?? null},
        ${body.modelo ?? null},
        ${body.categoriaId}::uuid,
        ${body.sedeActualId}::uuid,
        ${body.cuentadanteActualId || null}::uuid,
        ${body.estadoFisico ?? 'BUENO'},
        ${estadoOperativo},
        ${Number(body.valorAdquisicion ?? 0)},
        ${Number(body.valorResidual ?? 0)},
        ${body.fechaAdquisicion}::date,
        ${body.numeroFacturaContrato ?? null},
        ${body.proveedorNombre ?? null},
        ${fichaJson}::jsonb,
        ${Number(body.cantidadStock ?? 1)}
      )
      RETURNING id, placa_inventario
    `) as Array<{ id: string; placa_inventario: string }>;

    const created = inserted[0];
    if (!created) return jsonError('Error registrando bien.', 500, request, env);

    const ip = getClientIp(request);
    if (!auth.isMasterKey) {
      const acta = `ACTA-ING-${year}-${String(nextNum).padStart(4, '0')}`;
      const hash = await sha256Hex(`${acta}|${created.id}|${placa}|${new Date().toISOString()}`);
      const movRows = (await sql`
        INSERT INTO movimientos (
          empresa_id, numero_acta, tipo_movimiento, sede_destino_id, usuario_entrega_id, usuario_recibe_id, observaciones, hash_integridad
        ) VALUES (
          ${auth.empresaId}::uuid, ${acta}, 'INGRESO', ${body.sedeActualId}::uuid, ${auth.userId}::uuid, ${body.cuentadanteActualId || null}::uuid,
          ${'Incorporación oficial al inventario institucional.'}, ${hash}
        )
        RETURNING id
      `) as Array<{ id: string }>;
      if (movRows[0]?.id) {
        await sql`
          INSERT INTO movimiento_detalles (movimiento_id, bien_id, cantidad, estado_fisico_momento, observacion_individual)
          VALUES (${movRows[0].id}::uuid, ${created.id}::uuid, ${Number(body.cantidadStock ?? 1)}, ${body.estadoFisico ?? 'BUENO'}, 'Registro inicial')
        `;
      }
    }

    await writeAuditLog(sql, {
      empresaId: auth.empresaId,
      tablaAfectada: 'bienes',
      registroId: created.id,
      accion: 'INSERT',
      usuarioId: auth.isMasterKey ? null : auth.userId,
      ipAddress: ip,
      datosAnteriores: null,
      datosNuevos: { id: created.id, placaInventario: created.placa_inventario, nombre: body.nombre },
    });

    const fullRows = (await sql`
      SELECT
        b.*,
        c.nombre AS cat_nombre, c.tipo_bien AS cat_tipo_bien, c.vida_util_meses AS cat_vida_util_meses, c.codigo_contable AS cat_codigo_contable,
        s.nombre AS sede_nombre, s.codigo AS sede_codigo,
        u.nombre_completo AS cuentadante_nombre, u.email AS cuentadante_email, u.cargo AS cuentadante_cargo
      FROM bienes b
      JOIN categorias c ON c.id = b.categoria_id
      JOIN sedes s ON s.id = b.sede_actual_id
      LEFT JOIN usuarios u ON u.id = b.cuentadante_actual_id
      WHERE b.id = ${created.id}::uuid
      LIMIT 1
    `) as BienJoinedRow[];

    return jsonOk(fullRows[0] ? mapBien(fullRows[0]) : created, 201, request, env);
  }

  // Etiqueta PDF del bien
  const etiquetaMatch = pathname.match(/^\/api\/v1\/bienes\/([0-9a-fA-F-]+)\/etiqueta-pdf$/);
  if (etiquetaMatch && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA', 'AUDITOR']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
    const id = etiquetaMatch[1] ?? '';
    const rows = (await sql`
      SELECT b.placa_inventario, b.nombre, b.serial_fabricante, s.nombre AS sede_nombre
      FROM bienes b
      JOIN sedes s ON s.id = b.sede_actual_id
      WHERE b.id = ${id}::uuid
        AND b.deleted_at IS NULL
        AND (${auth.empresaId}::uuid IS NULL OR b.empresa_id = ${auth.empresaId}::uuid)
      LIMIT 1
    `) as Array<{ placa_inventario: string; nombre: string; serial_fabricante: string | null; sede_nombre: string }>;
    const bien = rows[0];
    if (!bien) return jsonError('Bien no encontrado.', 404, request, env);

    const pdfBytes = buildOfficialPdf(`ETIQUETA OFICIAL - SECRETARIA DE CULTURA`, [
      `Placa Institucional: ${bien.placa_inventario}`,
      `Activo: ${bien.nombre}`,
      `Serial: ${bien.serial_fabricante ?? 'N/A'}`,
      `Sede: ${bien.sede_nombre}`,
      `Consulta Publica QR: /consultar/${bien.placa_inventario}`,
    ]);
    return new Response(pdfBytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="etiqueta-${bien.placa_inventario}.pdf"`,
        ...buildCorsHeaders(request, env),
      },
    });
  }

  // Subida de evidencias directamente a Neon (contenido_base64)
  const archivosMatch = pathname.match(/^\/api\/v1\/bienes\/([0-9a-fA-F-]+)\/archivos$/);
  if (archivosMatch && request.method === 'POST') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
    const bienId = archivosMatch[1] ?? '';

    const ownRows = (await sql`
      SELECT id FROM bienes
      WHERE id = ${bienId}::uuid
        AND deleted_at IS NULL
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      LIMIT 1
    `) as Array<{ id: string }>;
    if (!ownRows[0]) return jsonError('Bien no encontrado.', 404, request, env);

    const formData = await request.formData();
    const fileEntry = extractFormFile(formData, 'file');
    const tipoArchivo = String(formData.get('tipoArchivo') ?? 'FOTO');

    if (!fileEntry) {
      return jsonError('Debe adjuntar un archivo en el campo file.', 400, request, env, 'VALIDATION_ERROR');
    }
    if (fileEntry.size > 4 * 1024 * 1024) {
      return jsonError('El archivo excede el límite de 4 MB para almacenamiento directo en Neon.', 413, request, env, 'PAYLOAD_TOO_LARGE');
    }

    const base64 = arrayBufferToBase64(await fileEntry.arrayBuffer());
    const uploaderId = auth.isMasterKey ? null : auth.userId;
    if (!uploaderId) {
      return jsonError('Debe autenticarse con un usuario válido para adjuntar evidencias.', 400, request, env);
    }

    const inserted = (await sql`
      INSERT INTO bien_archivos (
        bien_id, tipo_archivo, nombre_original, mime_type, tamanio_bytes, url_storage, contenido_base64, subido_por
      ) VALUES (
        ${bienId}::uuid,
        ${tipoArchivo},
        ${fileEntry.name},
        ${fileEntry.type || 'application/octet-stream'},
        ${fileEntry.size},
        'pending',
        ${base64},
        ${uploaderId}::uuid
      )
      RETURNING id, tipo_archivo, nombre_original, mime_type, created_at
    `) as Array<{ id: string; tipo_archivo: string; nombre_original: string; mime_type: string; created_at: string }>;

    const created = inserted[0];
    if (!created) return jsonError('Error guardando archivo en Neon.', 500, request, env);

    const publicUrl = `${url.origin}/api/v1/bienes/archivos/${created.id}`;
    await sql`UPDATE bien_archivos SET url_storage = ${publicUrl} WHERE id = ${created.id}::uuid`;

    return jsonOk(
      {
        id: created.id,
        tipoArchivo: created.tipo_archivo,
        nombreOriginal: created.nombre_original,
        mimeType: created.mime_type,
        urlStorage: publicUrl,
        createdAt: created.created_at,
      },
      201,
      request,
      env,
    );
  }

  // Detalle, actualización y soft-delete de un bien
  const bienMatch = pathname.match(/^\/api\/v1\/bienes\/([0-9a-fA-F-]+)$/);
  if (bienMatch) {
    const id = bienMatch[1] ?? '';

    if (request.method === 'GET') {
      const { auth, errorResponse } = await authenticateRequest(request, env);
      if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);

      const rows = (await sql`
        SELECT
          b.*,
          c.nombre AS cat_nombre, c.tipo_bien AS cat_tipo_bien, c.vida_util_meses AS cat_vida_util_meses, c.codigo_contable AS cat_codigo_contable,
          s.nombre AS sede_nombre, s.codigo AS sede_codigo,
          u.nombre_completo AS cuentadante_nombre, u.email AS cuentadante_email, u.cargo AS cuentadante_cargo
        FROM bienes b
        JOIN categorias c ON c.id = b.categoria_id
        JOIN sedes s ON s.id = b.sede_actual_id
        LEFT JOIN usuarios u ON u.id = b.cuentadante_actual_id
        WHERE b.id = ${id}::uuid
          AND b.deleted_at IS NULL
          AND (${auth.empresaId}::uuid IS NULL OR b.empresa_id = ${auth.empresaId}::uuid)
        LIMIT 1
      `) as BienJoinedRow[];
      const row = rows[0];
      if (!row) return jsonError('Bien no encontrado.', 404, request, env);

      const archivos = (await sql`
        SELECT id, tipo_archivo, nombre_original, mime_type, url_storage, created_at
        FROM bien_archivos
        WHERE bien_id = ${id}::uuid
        ORDER BY created_at DESC
      `) as Array<Record<string, unknown>>;

      return jsonOk(
        {
          ...mapBien(row),
          archivos: archivos.map((a) => ({
            id: a.id,
            tipoArchivo: a.tipo_archivo,
            nombreOriginal: a.nombre_original,
            mimeType: a.mime_type,
            urlStorage: a.url_storage,
            createdAt: a.created_at,
          })),
        },
        200,
        request,
        env,
      );
    }

    if (request.method === 'PATCH') {
      const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA']);
      if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);

      const prevRows = (await sql`
        SELECT * FROM bienes
        WHERE id = ${id}::uuid
          AND deleted_at IS NULL
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
        LIMIT 1
      `) as Array<Record<string, unknown>>;
      const prev = prevRows[0];
      if (!prev) return jsonError('Bien no encontrado.', 404, request, env);

      const body = await parseJsonBody<{
        nombre?: string;
        descripcion?: string;
        estadoFisico?: EstadoFisico;
        marca?: string;
        modelo?: string;
        fichaCultural?: JsonRecord;
      }>(request);

      const updatedRows = (await sql`
        UPDATE bienes
        SET
          nombre = ${body?.nombre ?? String(prev.nombre)},
          descripcion = ${body?.descripcion !== undefined ? body.descripcion : (prev.descripcion as string | null)},
          estado_fisico = ${body?.estadoFisico ?? String(prev.estado_fisico)},
          marca = ${body?.marca !== undefined ? body.marca : (prev.marca as string | null)},
          modelo = ${body?.modelo !== undefined ? body.modelo : (prev.modelo as string | null)},
          ficha_cultural = ${body?.fichaCultural ? JSON.stringify(body.fichaCultural) : (prev.ficha_cultural ? JSON.stringify(prev.ficha_cultural) : null)}::jsonb
        WHERE id = ${id}::uuid
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
        RETURNING id, nombre, estado_fisico
      `) as Array<Record<string, unknown>>;

      await writeAuditLog(sql, {
        empresaId: auth.empresaId,
        tablaAfectada: 'bienes',
        registroId: id,
        accion: 'UPDATE',
        usuarioId: auth.isMasterKey ? null : auth.userId,
        ipAddress: getClientIp(request),
        datosAnteriores: prev,
        datosNuevos: updatedRows[0] ?? null,
      });

      return jsonOk(updatedRows[0], 200, request, env);
    }

    if (request.method === 'DELETE') {
      const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA']);
      if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);

      const prevRows = (await sql`
        SELECT id, placa_inventario, nombre FROM bienes
        WHERE id = ${id}::uuid
          AND deleted_at IS NULL
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
        LIMIT 1
      `) as Array<Record<string, unknown>>;
      const prev = prevRows[0];
      if (!prev) return jsonError('Bien no encontrado.', 404, request, env);

      await sql`
        UPDATE bienes SET deleted_at = NOW()
        WHERE id = ${id}::uuid
          AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      `;
      await writeAuditLog(sql, {
        empresaId: auth.empresaId,
        tablaAfectada: 'bienes',
        registroId: id,
        accion: 'SOFT_DELETE',
        usuarioId: auth.isMasterKey ? null : auth.userId,
        ipAddress: getClientIp(request),
        datosAnteriores: prev,
        datosNuevos: { deletedAt: new Date().toISOString() },
      });
      return jsonOk({ message: 'Bien archivado mediante borrado lógico.' }, 200, request, env);
    }
  }

  return null;
}
