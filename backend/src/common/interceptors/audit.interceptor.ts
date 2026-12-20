import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuditService } from '../../modules/audit/audit.service';
import { AccionAudit } from '@prisma/client';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(private readonly auditService: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const method = request.method;

    // Solo se auditan las mutaciones
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      return next.handle();
    }

    const path = request.route?.path || request.url;
    // Omitir endpoints de login o refresh token para no almacenar contraseñas en logs
    if (path.includes('/auth/login') || path.includes('/auth/refresh')) {
      return next.handle();
    }

    const ip =
      request.headers['x-forwarded-for']?.toString().split(',')[0].trim() ||
      request.ip ||
      request.socket?.remoteAddress ||
      '127.0.0.1';

    const user = request.user;
    const accion = this.mapMethodToAction(method);
    const tabla = this.extractTableName(path);

    return next.handle().pipe(
      tap({
        next: async (responseBody) => {
          try {
            // Determinar el ID del registro afectado
            const registroId =
              responseBody?.id ||
              responseBody?.data?.id ||
              request.params?.id;

            if (registroId) {
              await this.auditService.recordAudit({
                tablaAfectada: tabla,
                registroId: String(registroId),
                accion,
                usuarioId: user?.id,
                ipAddress: String(ip),
                datosAnteriores: request._preloadedState || null,
                datosNuevos: responseBody?.data || responseBody || null,
              });
            }
          } catch (err) {
            this.logger.warn(`Error en interceptor de auditoría: ${(err as Error).message}`);
          }
        },
      }),
    );
  }

  private mapMethodToAction(method: string): AccionAudit {
    switch (method) {
      case 'POST':
        return AccionAudit.INSERT;
      case 'PUT':
      case 'PATCH':
        return AccionAudit.UPDATE;
      case 'DELETE':
        return AccionAudit.SOFT_DELETE;
      default:
        return AccionAudit.UPDATE;
    }
  }

  private extractTableName(path: string): string {
    const cleanPath = path.replace(/^\/api\/v\d+\//, '').replace(/^\//, '');
    const segments = cleanPath.split('/');
    const resource = segments[0] || 'desconocido';

    // Mapeo amigable a nombres de tabla oficial
    const mapping: Record<string, string> = {
      bienes: 'bienes',
      usuarios: 'usuarios',
      sedes: 'sedes',
      categorias: 'categorias',
      movimientos: 'movimientos',
      'bien-archivos': 'bien_archivos',
    };

    return mapping[resource] || resource;
  }
}
