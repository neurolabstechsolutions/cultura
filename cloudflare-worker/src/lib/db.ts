import { neon } from '@neondatabase/serverless';
import type { AccionAudit, JsonRecord, WorkerEnv } from '../types';

export function getSql(env: WorkerEnv) {
  if (!env.DATABASE_URL) {
    throw new Error('Secret DATABASE_URL no configurado en Cloudflare.');
  }
  return neon(env.DATABASE_URL);
}

export type NeonSql = ReturnType<typeof getSql>;

export async function writeAuditLog(
  sql: NeonSql,
  params: {
    empresaId?: string | null;
    tablaAfectada: string;
    registroId: string;
    accion: AccionAudit;
    usuarioId: string | null;
    ipAddress: string;
    datosAnteriores: JsonRecord | null;
    datosNuevos: JsonRecord | null;
  },
): Promise<void> {
  await sql`
    INSERT INTO audit_logs (
      empresa_id,
      tabla_afectada,
      registro_id,
      accion,
      usuario_id,
      ip_address,
      datos_anteriores,
      datos_nuevos
    ) VALUES (
      ${params.empresaId ?? null}::uuid,
      ${params.tablaAfectada},
      ${params.registroId}::uuid,
      ${params.accion},
      ${params.usuarioId},
      ${params.ipAddress},
      ${params.datosAnteriores ? JSON.stringify(params.datosAnteriores) : null}::jsonb,
      ${params.datosNuevos ? JSON.stringify(params.datosNuevos) : null}::jsonb
    )
  `;
}
