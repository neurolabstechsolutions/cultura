import { buildCorsHeaders, jsonError } from './lib/http';
import { handleAdminCatalogRoutes } from './routes/admin';
import { handleAuthRoutes } from './routes/auth';
import { handleBajasRoutes } from './routes/bajas';
import { handleBienesRoutes } from './routes/bienes';
import { handleHealth } from './routes/health';
import { handleAuditAndMigrationRoutes } from './routes/migracion_audit';
import { handleMovimientosRoutes } from './routes/movimientos';
import { handlePazYSalvoRoutes } from './routes/paz-y-salvo';
import { handleReportesRoutes } from './routes/reportes';
import { handleTenantsRoutes } from './routes/tenants';
import type { WorkerEnv } from './types';

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: buildCorsHeaders(request, env),
      });
    }

    try {
      if ((pathname === '/health' || pathname === '/api/v1/health') && request.method === 'GET') {
        return await handleHealth(request, env);
      }

      const handlers = [
        () => handleTenantsRoutes(request, env, pathname, url),
        () => handleAuthRoutes(request, env, pathname),
        () => handleAdminCatalogRoutes(request, env, pathname, url),
        () => handleBienesRoutes(request, env, pathname, url),
        () => handleMovimientosRoutes(request, env, pathname, url),
        () => handleBajasRoutes(request, env, pathname),
        () => handlePazYSalvoRoutes(request, env, pathname),
        () => handleReportesRoutes(request, env, pathname, url),
        () => handleAuditAndMigrationRoutes(request, env, pathname, url),
      ];

      for (const run of handlers) {
        const res = await run();
        if (res) return res;
      }

      return jsonError(`Ruta no encontrada: ${request.method} ${pathname}`, 404, request, env, 'NOT_FOUND');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error interno inesperado en Worker.';
      console.error(JSON.stringify({ event: 'worker_unhandled_error', path: pathname, message }));
      return jsonError(message, 500, request, env, 'INTERNAL_ERROR');
    }
  },
} satisfies ExportedHandler<WorkerEnv>;
