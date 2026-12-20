import { getSql } from '../lib/db';
import { jsonError, jsonOk } from '../lib/http';
import type { WorkerEnv } from '../types';

export async function handleHealth(request: Request, env: WorkerEnv): Promise<Response> {
  const startedAt = Date.now();
  try {
    const sql = getSql(env);
    await sql`SELECT 1 AS ok`;
    const pingMs = Date.now() - startedAt;
    return jsonOk(
      {
        ok: true,
        status: 'UP',
        service: 'cultura-inventario-api',
        database: 'neon-postgresql',
        pingMs,
        timestamp: new Date().toISOString(),
      },
      200,
      request,
      env,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error de conexión con Neon';
    console.error(JSON.stringify({ event: 'health_check_error', message }));
    return jsonError(`Error conectando a Neon PostgreSQL: ${message}`, 503, request, env, 'DB_UNAVAILABLE');
  }
}
