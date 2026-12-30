import { sha256Hex } from '../lib/crypto';
import { getSql, writeAuditLog } from '../lib/db';
import { authenticateRequest, buildCorsHeaders, getClientIp, jsonError, jsonOk } from '../lib/http';
import { buildOfficialPdf } from '../lib/pdf';
import type { WorkerEnv } from '../types';

export async function handlePazYSalvoRoutes(
  request: Request,
  env: WorkerEnv,
  pathname: string,
): Promise<Response | null> {
  const sql = getSql(env);

  // Validación pública QR de certificado emitido
  const validarMatch = pathname.match(/^\/api\/v1\/paz-y-salvo\/validar\/([^/]+)$/);
  if (validarMatch && request.method === 'GET') {
    const codigo = decodeURIComponent(validarMatch[1] ?? '');
    const logs = (await sql`
      SELECT id, registro_id, datos_nuevos, created_at
      FROM audit_logs
      WHERE tabla_afectada = 'paz_y_salvo'
        AND datos_nuevos->>'numeroCertificado' = ${codigo}
      LIMIT 1
    `) as Array<{ id: string; registro_id: string; datos_nuevos: Record<string, unknown>; created_at: string }>;
    const row = logs[0];
    if (!row) {
      return jsonError(
        `El certificado N° '${codigo}' no fue encontrado o no ha sido expedido por la Secretaría de Cultura.`,
        404,
        request,
        env,
      );
    }

    const datos = row.datos_nuevos;
    const numeroCertificado = String(datos.numeroCertificado ?? codigo);
    return jsonOk(
      {
        valido: true,
        mensaje: 'Certificado oficial auténtico verificado en Neon PostgreSQL.',
        numeroCertificado,
        funcionarioNombre: String(datos.usuarioNombre ?? ''),
        funcionarioDocumento: String(datos.usuarioDocumento ?? ''),
        fechaEmision: row.created_at,
        hashIntegridad: String(datos.hashIntegridad ?? ''),
        pdfUrl: `/api/v1/paz-y-salvo/${encodeURIComponent(numeroCertificado)}/pdf`,
        entidadEmisora: 'Secretaría de Cultura - República de Colombia',
      },
      200,
      request,
      env,
    );
  }

  // Descarga PDF de Paz y Salvo
  const pdfMatch = pathname.match(/^\/api\/v1\/paz-y-salvo\/([^/]+)\/pdf$/);
  if (pdfMatch && request.method === 'GET') {
    const codigo = decodeURIComponent(pdfMatch[1] ?? '');
    const logs = (await sql`
      SELECT datos_nuevos, created_at
      FROM audit_logs
      WHERE tabla_afectada = 'paz_y_salvo'
        AND datos_nuevos->>'numeroCertificado' = ${codigo}
      LIMIT 1
    `) as Array<{ datos_nuevos: Record<string, unknown>; created_at: string }>;
    const row = logs[0];
    if (!row) return jsonError('Certificado no encontrado.', 404, request, env);
    const d = row.datos_nuevos;
    const pdf = buildOfficialPdf('CERTIFICADO OFICIAL DE PAZ Y SALVO', [
      `Certificado No: ${String(d.numeroCertificado ?? codigo)}`,
      `Fecha Expedicion: ${row.created_at}`,
      `Funcionario: ${String(d.usuarioNombre ?? '')}`,
      `Documento: ${String(d.usuarioDocumento ?? '')}`,
      `Cargo: ${String(d.usuarioCargo ?? 'Funcionario')}`,
      `Estado de Custodia: 0 BIENES PENDIENTES A CARGO`,
      `Expedido por: ${String(d.emisorNombre ?? 'Almacen General')}`,
      `Hash SHA-256: ${String(d.hashIntegridad ?? '')}`,
    ]);
    return new Response(pdf, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${codigo}.pdf"`,
        ...buildCorsHeaders(request, env),
      },
    });
  }

  // Consulta preventiva de custodia
  const consultarMatch = pathname.match(/^\/api\/v1\/paz-y-salvo\/consultar\/([0-9a-fA-F-]+)$/);
  if (consultarMatch && request.method === 'GET') {
    const { auth, errorResponse } = await authenticateRequest(request, env);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
    const userId = consultarMatch[1] ?? '';

    const uRows = (await sql`
      SELECT id, nombre_completo, numero_documento, cargo, dependencia, email, is_active
      FROM usuarios
      WHERE id = ${userId}::uuid
        AND deleted_at IS NULL
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      LIMIT 1
    `) as Array<Record<string, unknown>>;
    const usuario = uRows[0];
    if (!usuario) return jsonError('El usuario especificado no existe.', 404, request, env);

    const bienes = (await sql`
      SELECT b.*, s.nombre AS sede_nombre, s.codigo AS sede_codigo, c.nombre AS cat_nombre, c.tipo_bien AS cat_tipo_bien
      FROM bienes b
      JOIN sedes s ON s.id = b.sede_actual_id
      JOIN categorias c ON c.id = b.categoria_id
      WHERE b.cuentadante_actual_id = ${userId}::uuid
        AND (${auth.empresaId}::uuid IS NULL OR b.empresa_id = ${auth.empresaId}::uuid)
        AND b.estado_operativo <> 'DADO_DE_BAJA'
        AND b.deleted_at IS NULL
      ORDER BY b.nombre ASC
    `) as Array<Record<string, unknown>>;

    const bienesPendientes = bienes.map((b) => ({
      id: b.id,
      placaInventario: b.placa_inventario,
      nombre: b.nombre,
      estadoOperativo: b.estado_operativo,
      valorAdquisicion: Number(b.valor_adquisicion),
      sedeActual: { id: b.sede_actual_id, nombre: b.sede_nombre, codigo: b.sede_codigo },
      categoria: { id: b.categoria_id, nombre: b.cat_nombre, tipoBien: b.cat_tipo_bien },
    }));

    const pazYSalvo = bienesPendientes.length === 0;
    return jsonOk(
      {
        usuario: {
          id: usuario.id,
          nombreCompleto: usuario.nombre_completo,
          numeroDocumento: usuario.numero_documento,
          cargo: usuario.cargo,
          dependencia: usuario.dependencia,
          email: usuario.email,
          isActive: usuario.is_active,
        },
        pazYSalvo,
        totalBienesPendientes: bienesPendientes.length,
        mensaje: pazYSalvo
          ? 'El funcionario se encuentra a Paz y Salvo (0 bienes activos a su cargo).'
          : `El funcionario tiene ${bienesPendientes.length} bien(es) pendiente(s) a su cargo.`,
        bienesPendientes,
      },
      200,
      request,
      env,
    );
  }

  // Emisión oficial de Paz y Salvo
  const generarMatch = pathname.match(/^\/api\/v1\/paz-y-salvo\/generar\/([0-9a-fA-F-]+)$/);
  if (generarMatch && request.method === 'POST') {
    const { auth, errorResponse } = await authenticateRequest(request, env, ['SUPER_ADMIN', 'ALMACENISTA']);
    if (errorResponse || !auth) return errorResponse ?? jsonError('No autorizado.', 401, request, env);
    const userId = generarMatch[1] ?? '';

    const uRows = (await sql`
      SELECT id, nombre_completo, numero_documento, cargo, dependencia
      FROM usuarios
      WHERE id = ${userId}::uuid
        AND deleted_at IS NULL
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
      LIMIT 1
    `) as Array<Record<string, unknown>>;
    const usuario = uRows[0];
    if (!usuario) return jsonError('Usuario no encontrado.', 404, request, env);

    const pendientesRows = (await sql`
      SELECT COUNT(*)::int AS total
      FROM bienes
      WHERE cuentadante_actual_id = ${userId}::uuid
        AND (${auth.empresaId}::uuid IS NULL OR empresa_id = ${auth.empresaId}::uuid)
        AND estado_operativo <> 'DADO_DE_BAJA'
        AND deleted_at IS NULL
    `) as Array<{ total: number }>;
    const pendientes = pendientesRows[0]?.total ?? 0;
    if (pendientes > 0) {
      return jsonError(
        `Impedimento Fiscal: El funcionario tiene ${pendientes} bien(es) pendiente(s) a su cargo.`,
        400,
        request,
        env,
        'VALIDATION_ERROR',
      );
    }

    const year = new Date().getUTCFullYear();
    const countRows = (await sql`SELECT COUNT(*)::int AS total FROM audit_logs WHERE tabla_afectada = 'paz_y_salvo'`) as Array<{ total: number }>;
    const numeroCertificado = `CERT-PYS-${year}-${String((countRows[0]?.total ?? 0) + 1).padStart(5, '0')}`;
    const fechaEmision = new Date().toISOString();
    const hashIntegridad = await sha256Hex(`${numeroCertificado}|${fechaEmision}|${userId}|${auth.userId}|PAZ_Y_SALVO`);

    await writeAuditLog(sql, {
      empresaId: auth.empresaId,
      tablaAfectada: 'paz_y_salvo',
      registroId: userId,
      accion: 'INSERT',
      usuarioId: auth.isMasterKey ? null : auth.userId,
      ipAddress: getClientIp(request),
      datosAnteriores: null,
      datosNuevos: {
        numeroCertificado,
        hashIntegridad,
        usuarioNombre: usuario.nombre_completo,
        usuarioDocumento: usuario.numero_documento,
        usuarioCargo: usuario.cargo,
        usuarioDependencia: usuario.dependencia,
        emisorNombre: auth.nombreCompleto,
      },
    });

    return jsonOk(
      {
        numeroCertificado,
        hashIntegridad,
        fechaEmision,
        pdfUrl: `/api/v1/paz-y-salvo/${numeroCertificado}/pdf`,
      },
      201,
      request,
      env,
    );
  }

  return null;
}
