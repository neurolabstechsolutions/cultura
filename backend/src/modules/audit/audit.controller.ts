import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Rol } from '@prisma/client';

@ApiTags('Auditoría Forense (Audit Logs)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @Roles(Rol.AUDITOR, Rol.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Consultar pistas de auditoría inmutables',
    description: 'Permite a los auditores y administradores consultar los eventos de inserción, edición y baja lógica.',
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'tabla', required: false, example: 'bienes' })
  @ApiQuery({ name: 'usuarioId', required: false })
  @ApiResponse({ status: 200, description: 'Listado de logs con metadatos de paginación.' })
  async findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '20',
    @Query('tabla') tabla?: string,
    @Query('usuarioId') usuarioId?: string,
  ) {
    return this.auditService.findAll(Number(page), Number(limit), tabla, usuarioId);
  }

  @Get(':id')
  @Roles(Rol.AUDITOR, Rol.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Consultar el snapshot detallado de un evento de auditoría',
    description: 'Retorna los datos anteriores y datos nuevos en formato JSON para comparativa visual (Diff).',
  })
  @ApiResponse({ status: 200, description: 'Detalle del log encontrado.' })
  @ApiResponse({ status: 404, description: 'Log de auditoría no encontrado.' })
  async findOne(@Param('id') id: string) {
    return this.auditService.findOne(id);
  }
}
