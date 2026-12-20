import {
  Controller,
  Get,
  Post,
  Res,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { MigracionService } from './services/migracion.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Rol } from '@prisma/client';

@ApiTags('Migración e Ingesta Masiva de Datos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('migracion')
export class MigracionController {
  constructor(private readonly migracionService: MigracionService) {}

  @Get('plantilla')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA)
  @ApiOperation({
    summary: 'Descargar plantilla oficial de importación masiva en formato Excel (.xlsx)',
    description:
      'Genera y descarga el libro de cálculo con los encabezados normalizados y las hojas de consulta de sedes y categorías.',
  })
  @ApiResponse({ status: 200, description: 'Archivo binario Excel (.xlsx) con la plantilla oficial.' })
  async getPlantilla(@Res() res: Response) {
    const buffer = await this.migracionService.generarPlantillaExcel();

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Plantilla_Oficial_Carga_Inventario_Cultura.xlsx"',
    );

    return res.send(buffer);
  }

  @Post('validar')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA)
  @ApiOperation({
    summary: 'Análisis y validación previa en memoria del archivo Excel (Dry-Run)',
    description:
      'Examina el archivo sin escribir en la base de datos. Detecta seriales duplicados, sedes o categorías inexistentes.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Diagnóstico del archivo con semáforo y detalle de inconsistencias.' })
  @ApiResponse({ status: 400, description: 'Archivo inválido o ausente.' })
  @UseInterceptors(FileInterceptor('file'))
  async validarArchivo(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Debe suministrar un archivo Excel (.xlsx) en el campo "file".');
    }
    return this.migracionService.validarArchivoExcel(file.buffer);
  }

  @Post('importar')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA)
  @ApiOperation({
    summary: 'Carga transaccional e ingesta masiva de inventario a la base de datos',
    description:
      'Valida y procesa el archivo Excel, genera automáticamente las placas consecutivas y crea los registros en la base de datos.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Importación masiva exitosa con resumen de conciliación.' })
  @ApiResponse({ status: 400, description: 'Errores de validación en el archivo que impiden la carga.' })
  @UseInterceptors(FileInterceptor('file'))
  async importarDatos(@UploadedFile() file: Express.Multer.File, @Req() req: any) {
    if (!file) {
      throw new BadRequestException('Debe suministrar un archivo Excel (.xlsx) en el campo "file".');
    }
    return this.migracionService.importarDatos(file.buffer, req.user.id);
  }
}
