import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { BajasService } from './services/bajas.service';
import { SolicitarBajaDto } from './dto/solicitar-baja.dto';
import { AprobarBajaDto } from './dto/aprobar-baja.dto';
import { RechazarBajaDto } from './dto/rechazar-baja.dto';
import { QueryBajasDto } from './dto/query-bajas.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Rol } from '@prisma/client';

@ApiTags('Bajas de Inventario y Enajenaciones')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('bajas')
export class BajasController {
  constructor(private readonly bajasService: BajasService) {}

  @Post('solicitar')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA)
  @ApiOperation({
    summary: 'Registrar solicitud de baja para un activo inservible u obsoleto',
    description: 'Pone el activo en estado EN_PROCESO_BAJA y adjunta el concepto técnico pericial.',
  })
  @ApiResponse({ status: 201, description: 'Solicitud de baja registrada exitosamente.' })
  @ApiResponse({ status: 400, description: 'El bien ya está en baja o en préstamo.' })
  solicitarBaja(@Body() dto: SolicitarBajaDto, @Req() req: any) {
    return this.bajasService.solicitarBaja(dto, req.user.id);
  }

  @Post(':bienId/aprobar')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA)
  @ApiOperation({
    summary: 'Aprobar formalmente la baja por parte del Comité',
    description:
      'Emite el Acta Oficial de Baja con hash SHA-256, genera el PDF respaldado en MinIO y bloquea permanentemente el activo a DADO_DE_BAJA.',
  })
  @ApiResponse({ status: 200, description: 'Baja aprobada y acta oficial emitida.' })
  @ApiResponse({ status: 400, description: 'El bien ya se encuentra dado de baja.' })
  aprobarBaja(
    @Param('bienId') bienId: string,
    @Body() dto: AprobarBajaDto,
    @Req() req: any,
  ) {
    return this.bajasService.aprobarBaja(bienId, dto, req.user.id);
  }

  @Post(':bienId/rechazar')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA)
  @ApiOperation({
    summary: 'Rechazar la solicitud de baja por parte del Comité',
    description: 'Retorna el bien a estado DISPONIBLE o ASIGNADO según la decisión del comité.',
  })
  @ApiResponse({ status: 200, description: 'Solicitud de baja rechazada.' })
  rechazarBaja(
    @Param('bienId') bienId: string,
    @Body() dto: RechazarBajaDto,
    @Req() req: any,
  ) {
    return this.bajasService.rechazarBaja(bienId, dto, req.user.id);
  }

  @Get('pendientes')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.AUDITOR)
  @ApiOperation({
    summary: 'Listado de bienes con solicitud de baja en trámite (EN_PROCESO_BAJA)',
  })
  @ApiResponse({ status: 200, description: 'Listado paginado de solicitudes pendientes.' })
  getPendientes(@Query() query: QueryBajasDto) {
    return this.bajasService.getPendientes(query);
  }

  @Get('historico')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.AUDITOR)
  @ApiOperation({
    summary: 'Histórico de activos dados de baja definitiva (DADO_DE_BAJA)',
  })
  @ApiResponse({ status: 200, description: 'Listado paginado del histórico de bajas.' })
  getHistorico(@Query() query: QueryBajasDto) {
    return this.bajasService.getHistorico(query);
  }
}
