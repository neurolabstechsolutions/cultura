import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { AccionAudit } from '@prisma/client';

export interface CreateAuditLogParams {
  tablaAfectada: string;
  registroId: string;
  accion: AccionAudit;
  usuarioId?: string;
  ipAddress?: string;
  datosAnteriores?: any;
  datosNuevos?: any;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Registra una mutación en audit_logs de forma inmutable
   */
  async recordAudit(params: CreateAuditLogParams): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          tablaAfectada: params.tablaAfectada,
          registroId: params.registroId,
          accion: params.accion,
          usuarioId: params.usuarioId || null,
          ipAddress: params.ipAddress || null,
          datosAnteriores: params.datosAnteriores ? params.datosAnteriores : undefined,
          datosNuevos: params.datosNuevos ? params.datosNuevos : undefined,
        },
      });
    } catch (error) {
      // No debe romper la transacción principal pero sí loguearse como error crítico
      this.logger.error(
        `❌ Error registrando pista de auditoría en ${params.tablaAfectada}: ${(error as Error).message}`,
        (error as Error).stack,
      );
    }
  }

  /**
   * Consulta paginada de logs de auditoría para el perfil AUDITOR o SUPER_ADMIN
   */
  async findAll(page: number = 1, limit: number = 20, tabla?: string, usuarioId?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};

    if (tabla) {
      where.tablaAfectada = tabla;
    }
    if (usuarioId) {
      where.usuarioId = usuarioId;
    }

    const [total, logs] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          usuario: {
            select: {
              id: true,
              nombreCompleto: true,
              email: true,
              rol: true,
            },
          },
        },
      }),
    ]);

    // Convertir BigInt id a string para serialización JSON segura
    const serializedLogs = logs.map((log) => ({
      ...log,
      id: log.id.toString(),
    }));

    return {
      data: serializedLogs,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Obtiene el detalle de un log específico con el diff de cambios
   */
  async findOne(id: string) {
    const log = await this.prisma.auditLog.findUnique({
      where: { id: BigInt(id) },
      include: {
        usuario: {
          select: {
            id: true,
            nombreCompleto: true,
            email: true,
            rol: true,
          },
        },
      },
    });

    if (!log) {
      return null;
    }

    return {
      ...log,
      id: log.id.toString(),
    };
  }
}
