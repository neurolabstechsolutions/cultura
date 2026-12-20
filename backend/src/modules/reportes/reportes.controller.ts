import {
  Controller,
  Get,
  Param,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Response } from 'express';
import { ReportesService } from './services/reportes.service';
import { ReporteQueryDto } from './dto/reporte-query.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Rol } from '@prisma/client';

@ApiTags('Reportes e Informes Contables y Patrimoniales')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportesService: ReportesService) {}

  @Get('inventario-general')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.AUDITOR)
  @ApiOperation({
    summary: 'Reporte de Inventario General Valorizado (JSON o Excel)',
    description:
      'Genera el consolidado de activos valorizados con filtros por sede, categoría y estado. Admite descarga en libro Excel (.xlsx).',
  })
  @ApiResponse({ status: 200, description: 'Datos del inventario o archivo binario .xlsx.' })
  async getInventarioGeneral(
    @Query() query: ReporteQueryDto,
    @Res() res: Response,
  ) {
    const result = await this.reportesService.getInventarioGeneral(query);

    if (query.formato === 'excel' && Buffer.isBuffer(result)) {
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="Inventario-General-Cultura-${new Date().toISOString().substring(0, 10)}.xlsx"`,
      );
      return res.send(result);
    }

    return res.json(result);
  }

  @Get('depreciacion')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.AUDITOR)
  @ApiOperation({
    summary: 'Cálculo de Depreciación Contable Lineal Mensual (JSON o Excel)',
    description:
      'Calcula la depreciación acumulada y saldos netos en libros para bienes Devolutivos. Excluye bienes de tipo CULTURAL.',
  })
  @ApiResponse({ status: 200, description: 'Datos contables de depreciación o archivo .xlsx.' })
  async getDepreciacion(
    @Query() query: ReporteQueryDto,
    @Res() res: Response,
  ) {
    const result = await this.reportesService.getDepreciacion(query);

    if (query.formato === 'excel' && Buffer.isBuffer(result)) {
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="Depreciacion-Contable-Cultura-${new Date().toISOString().substring(0, 10)}.xlsx"`,
      );
      return res.send(result);
    }

    return res.json(result);
  }

  @Get('patrimonio-cultural')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.AUDITOR, Rol.CUENTADANTE)
  @ApiOperation({
    summary: 'Censo Especializado de Patrimonio Cultural y Obras de Arte (JSON o Excel)',
    description:
      'Catálogo patrimonial de esculturas, obras pictóricas, piezas arqueológicas e instrumentos históricos con ficha técnica.',
  })
  @ApiResponse({ status: 200, description: 'Catálogo cultural o archivo .xlsx.' })
  async getPatrimonioCultural(
    @Query() query: ReporteQueryDto,
    @Res() res: Response,
  ) {
    const result = await this.reportesService.getPatrimonioCultural(query);

    if (query.formato === 'excel' && Buffer.isBuffer(result)) {
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="Censo-Patrimonio-Cultural-${new Date().toISOString().substring(0, 10)}.xlsx"`,
      );
      return res.send(result);
    }

    return res.json(result);
  }

  @Get('kardex/:bienId')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.AUDITOR, Rol.CUENTADANTE)
  @ApiOperation({
    summary: 'Kardex Cronológico Histórico de un Activo',
    description:
      'Retorna la trazabilidad completa de traslados, préstamos, actas y novedades sufridas por el activo desde su registro.',
  })
  @ApiResponse({ status: 200, description: 'Historial del kardex retornado exitosamente.' })
  @ApiResponse({ status: 404, description: 'Activo no encontrado.' })
  getKardexBien(@Param('bienId') bienId: string) {
    return this.reportesService.getKardexBien(bienId);
  }
}
