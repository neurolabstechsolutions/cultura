import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: ['warn', 'error'],
    });
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log('✅ Conexión establecida con la base de datos PostgreSQL.');

    // Middleware de Borrado Lógico (Soft Delete) y Filtro Global
    this.$use(async (params, next) => {
      const modelsWithSoftDelete = ['Sede', 'Usuario', 'Bien'];

      if (params.model && modelsWithSoftDelete.includes(params.model)) {
        // 1. Interceptar DELETE para convertirlo en UPDATE con deletedAt = now()
        if (params.action === 'delete') {
          params.action = 'update';
          params.args['data'] = { deletedAt: new Date() };
        }

        if (params.action === 'deleteMany') {
          params.action = 'updateMany';
          if (params.args.data !== undefined) {
            params.args.data['deletedAt'] = new Date();
          } else {
            params.args['data'] = { deletedAt: new Date() };
          }
        }

        // 2. Interceptar consultas de lectura para filtrar registros borrados
        if (
          params.action === 'findUnique' ||
          params.action === 'findFirst' ||
          params.action === 'findMany' ||
          params.action === 'count'
        ) {
          if (!params.args) {
            params.args = {};
          }
          if (!params.args.where) {
            params.args.where = {};
          }

          // Si la consulta no pide explícitamente incluir los eliminados
          if (params.args.where.deletedAt === undefined) {
            params.args.where.deletedAt = null;
          }
        }
      }

      return next(params);
    });
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('🔌 Conexión con PostgreSQL cerrada correctamente.');
  }
}
