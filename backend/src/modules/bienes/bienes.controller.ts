import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Res,
  HttpStatus,
  ParseFilePipe,
  MaxFileSizeValidator,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { BienesService } from './services/bienes.service';
import { CreateBienDto } from './dto/create-bien.dto';
import { UpdateBienDto } from './dto/update-bien.dto';
import { QueryBienesDto } from './dto/query-bienes.dto';
import { UploadArchivoDto } from './dto/upload-archivo.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Rol } from '@prisma/client';

@ApiTags('Bienes e Inventario (Core)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('bienes')
export class BienesController {
  constructor(private readonly bienesService: BienesService) {}

  @Post()
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA)
  @ApiOperation({
    summary: 'Registrar nuevo activo con placa única automática',
    description: 'Admite activos devolutivos, de consumo y patrimonio cultural (con ficha_cultural JSONB).',
  })
  @ApiResponse({ status: 201, description: 'Bien registrado con su placa oficial asignada.' })
  async create(@Body() createBienDto: CreateBienDto) {
    return this.bienesService.create(createBienDto);
  }

  @Get()
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.AUDITOR)
  @ApiOperation({ summary: 'Listar bienes con paginación y filtros multicriterio' })
  @ApiResponse({ status: 200, description: 'Listado de bienes con metadatos.' })
  async findAll(@Query() query: QueryBienesDto) {
    return this.bienesService.findAll(query);
  }

  @Get('mis-bienes')
  @ApiOperation({
    summary: 'Consultar bienes asignados al cuentadante autenticado',
    description: 'Retorna exclusivamente los activos bajo la responsabilidad legal del usuario en sesión.',
  })
  @ApiResponse({ status: 200, description: 'Listado de bienes a cargo del cuentadante.' })
  async findMisBienes(
    @CurrentUser('id') userId: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '20',
  ) {
    return this.bienesService.findMisBienes(userId, Number(page), Number(limit));
  }

  @Public()
  @Get('publico/:id')
  @ApiOperation({
    summary: 'Consulta pública ligera vía escaneo de código QR',
    description: 'Endpoint abierto que no requiere JWT, para verificar en campo la sede y autenticidad del bien.',
  })
  @ApiResponse({ status: 200, description: 'Ficha pública básica del activo.' })
  @ApiResponse({ status: 404, description: 'Activo no encontrado.' })
  async findPublicInfo(@Param('id') id: string) {
    return this.bienesService.findPublicInfo(id);
  }

  @Get(':id/etiqueta-pdf')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.AUDITOR)
  @ApiOperation({
    summary: 'Generar y descargar etiqueta adhesiva térmica con código QR en PDF',
    description: 'Genera en memoria un documento PDF listo para imprimir en impresoras térmicas (50mm x 30mm o estándar).',
  })
  @ApiResponse({ status: 200, description: 'Archivo binario PDF generado.' })
  async getEtiquetaPdf(@Param('id') id: string, @Res() res: Response) {
    const pdfBuffer = await this.bienesService.getEtiquetaPdf(id);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="etiqueta-${id}.pdf"`,
      'Content-Length': pdfBuffer.length,
    });

    res.status(HttpStatus.OK).end(pdfBuffer);
  }

  @Get(':id')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.CUENTADANTE, Rol.AUDITOR)
  @ApiOperation({ summary: 'Consultar detalle completo de un bien por UUID' })
  @ApiResponse({ status: 200, description: 'Bien encontrado con archivos y ficha cultural.' })
  @ApiResponse({ status: 404, description: 'Bien no encontrado.' })
  async findOne(@Param('id') id: string) {
    return this.bienesService.findOne(id);
  }

  @Patch(':id')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA)
  @ApiOperation({ summary: 'Modificar datos de un activo (Solo Almacén y Super Admin)' })
  @ApiResponse({ status: 200, description: 'Activo modificado.' })
  async update(@Param('id') id: string, @Body() updateBienDto: UpdateBienDto) {
    return this.bienesService.update(id, updateBienDto);
  }

  @Delete(':id')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA)
  @ApiOperation({ summary: 'Borrado lógico de un activo' })
  @ApiResponse({ status: 200, description: 'Activo marcado como eliminado lógicamente.' })
  async remove(@Param('id') id: string) {
    return this.bienesService.remove(id);
  }

  @Post(':id/archivos')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Subir fotografía de evidencia o factura PDF a MinIO S3',
    description: 'Guarda el archivo en el bucket S3 institucional y crea el registro en bien_archivos.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        tipoArchivo: {
          type: 'string',
          enum: ['FOTO', 'FACTURA', 'MANUAL', 'CONCEPTO_TECNICO', 'OTRO'],
          example: 'FOTO',
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Archivo subido y vinculado exitosamente.' })
  async uploadArchivo(
    @Param('id') id: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10 MB máximo
        ],
      }),
    )
    file: Express.Multer.File,
    @Body() uploadArchivoDto: UploadArchivoDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.bienesService.uploadArchivo(id, file, uploadArchivoDto.tipoArchivo, userId);
  }
}
