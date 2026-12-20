import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from './common/decorators/public.decorator';
import { PrismaService } from './database/prisma.service';

@ApiTags('Estado del Sistema (Health)')
@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Verificación del estado operativo de la API y base de datos' })
  @ApiResponse({ status: 200, description: 'Servicio en línea.' })
  async getHealth() {
    let dbStatus = 'connected';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      dbStatus = 'disconnected';
    }

    return {
      status: 'ok',
      service: 'Sistema de Gestión de Inventario - Secretaría de Cultura',
      database: dbStatus,
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    };
  }
}
