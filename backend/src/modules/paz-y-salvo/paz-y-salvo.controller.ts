import {
  Controller,
  Get,
  Post,
  Param,
  UseGuards,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { PazYSalvoService } from './services/paz-y-salvo.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Rol } from '@prisma/client';

@ApiTags('Paz y Salvo de Inventario')
@Controller('paz-y-salvo')
export class PazYSalvoController {
  constructor(private readonly pazYSalvoService: PazYSalvoService) {}

  @Get('consultar/:userId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.CUENTADANTE, Rol.AUDITOR)
  @ApiOperation({
    summary: 'Consultar estado preventivo de custodia y bienes a cargo de un funcionario',
    description:
      'Retorna si el usuario está a Paz y Salvo (0 bienes activos a cargo) o lista los activos pendientes.',
  })
  @ApiResponse({ status: 200, description: 'Consulta de custodia ejecutada exitosamente.' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado.' })
  consultar(@Param('userId') userId: string) {
    return this.pazYSalvoService.consultarEstado(userId);
  }

  @Post('generar/:userId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA)
  @ApiOperation({
    summary: 'Expedir Certificado Oficial de Paz y Salvo en PDF con QR y SHA-256',
    description:
      'Valida que el funcionario tenga 0 bienes activos asignados. Si tiene pendientes, rechaza con 400 Bad Request.',
  })
  @ApiResponse({ status: 201, description: 'Certificado de Paz y Salvo expedido exitosamente.' })
  @ApiResponse({ status: 400, description: 'El funcionario tiene bienes pendientes a su cargo.' })
  generar(@Param('userId') userId: string, @Req() req: any) {
    return this.pazYSalvoService.generarCertificado(userId, req.user.id);
  }

  @Get('validar/:codigo')
  @Public()
  @ApiOperation({
    summary: 'Validación pública de autenticidad de un Certificado de Paz y Salvo',
    description: 'Endpoint público consumible al escanear el código QR impreso en el certificado.',
  })
  @ApiResponse({ status: 200, description: 'Certificado auténtico y verificado.' })
  @ApiResponse({ status: 404, description: 'Certificado no encontrado o no expedido.' })
  validar(@Param('codigo') codigo: string) {
    return this.pazYSalvoService.validarCertificado(codigo);
  }
}
