import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Res,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { MovimientosService } from './services/movimientos.service';
import { CreateTrasladoDto } from './dto/create-traslado.dto';
import { CreatePrestamoDto } from './dto/create-prestamo.dto';
import { RetornoPrestamoDto } from './dto/retorno-prestamo.dto';
import { QueryMovimientosDto } from './dto/query-movimientos.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Rol } from '@prisma/client';

@ApiTags('Movimientos, Actas y Préstamos (Kardex)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('movimientos')
export class MovimientosController {
  constructor(private readonly movimientosService: MovimientosService) {}

  @Post('traslado')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA)
  @ApiOperation({
    summary: 'Registrar traslado o asignación masiva de bienes entre sedes',
    description:
      'Ejecuta una transacción atómica, genera el Acta Oficial en PDF con código hash SHA-256 y actualiza la ubicación y cuentadante.',
  })
  @ApiResponse({ status: 201, description: 'Movimiento creado y acta generada en MinIO S3.' })
  async createTraslado(
    @Body() dto: CreateTrasladoDto,
    @CurrentUser('id') usuarioId: string,
  ) {
    return this.movimientosService.createTraslado(dto, usuarioId);
  }

  @Post('prestamo')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA)
  @ApiOperation({
    summary: 'Registrar préstamo temporal de equipos para eventos culturales a terceros',
    description:
      'Registra solicitante externo, motivo cultural, fecha perentoria de devolución y genera el acta ACTA-PRES.',
  })
  @ApiResponse({ status: 201, description: 'Préstamo registrado y bienes en estado EN_PRESTAMO.' })
  async createPrestamo(
    @Body() dto: CreatePrestamoDto,
    @CurrentUser('id') usuarioId: string,
  ) {
    return this.movimientosService.createPrestamo(dto, usuarioId);
  }

  @Post(':id/retorno')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA)
  @ApiOperation({
    summary: 'Registrar devolución de préstamo con inspección física de los activos',
    description:
      'Cierra el préstamo, actualiza el estado físico de cada activo y genera el Acta Oficial de Reintegro ACTA-DEV.',
  })
  @ApiResponse({ status: 201, description: 'Bienes reintegrados al inventario disponible.' })
  async retornoPrestamo(
    @Param('id') id: string,
    @Body() dto: RetornoPrestamoDto,
    @CurrentUser('id') usuarioId: string,
  ) {
    return this.movimientosService.retornoPrestamo(id, dto, usuarioId);
  }

  @Get('prestamos/semaforo')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.AUDITOR)
  @ApiOperation({
    summary: 'Consultar semáforo operativo de préstamos para eventos',
    description: 'Clasifica préstamos en VERDE (en plazo), AMARILLO (vence en < 24h) y ROJO (vencido).',
  })
  @ApiResponse({ status: 200, description: 'Resumen y listado clasificado por semáforo.' })
  async getSemaforoPrestamos() {
    return this.movimientosService.getSemaforoPrestamos();
  }

  @Get()
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.CUENTADANTE, Rol.AUDITOR)
  @ApiOperation({ summary: 'Listar movimientos y actas oficiales con filtros' })
  @ApiResponse({ status: 200, description: 'Listado de movimientos.' })
  async findAll(@Query() query: QueryMovimientosDto) {
    return this.movimientosService.findAll(query);
  }

  @Get(':id/pdf')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.CUENTADANTE, Rol.AUDITOR)
  @ApiOperation({
    summary: 'Descargar o visualizar el documento PDF oficial del Acta',
    description: 'Transmite el PDF con membrete institucional, tabla de bienes y hash SHA-256 impreso.',
  })
  @ApiResponse({ status: 200, description: 'Archivo binario PDF del acta.' })
  async getActaPdf(@Param('id') id: string, @Res() res: Response) {
    const pdfBuffer = await this.movimientosService.getActaPdf(id);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="acta-${id}.pdf"`,
      'Content-Length': pdfBuffer.length,
    });

    res.status(HttpStatus.OK).end(pdfBuffer);
  }

  @Get(':id')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.CUENTADANTE, Rol.AUDITOR)
  @ApiOperation({ summary: 'Consultar detalle completo de un movimiento por UUID' })
  @ApiResponse({ status: 200, description: 'Movimiento encontrado con detalle de bienes.' })
  async findOne(@Param('id') id: string) {
    return this.movimientosService.findOne(id);
  }

  @Post(':id/firmar')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.CUENTADANTE)
  @ApiOperation({ summary: 'Firmar o aceptar digitalmente el Acta Oficial' })
  @ApiResponse({ status: 200, description: 'Acta marcada como firmada digitalmente.' })
  async firmarActa(@Param('id') id: string) {
    return this.movimientosService.firmarActa(id);
  }
}
