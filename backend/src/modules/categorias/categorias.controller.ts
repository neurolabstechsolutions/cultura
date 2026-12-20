import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CategoriasService } from './categorias.service';
import { CreateCategoriaDto } from './dto/create-categoria.dto';
import { UpdateCategoriaDto } from './dto/update-categoria.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Rol, TipoBien } from '@prisma/client';

@ApiTags('Catálogo de Categorías')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('categorias')
export class CategoriasController {
  constructor(private readonly categoriasService: CategoriasService) {}

  @Post()
  @Roles(Rol.SUPER_ADMIN)
  @ApiOperation({ summary: 'Crear nueva categoría de bienes (Solo SUPER_ADMIN)' })
  @ApiResponse({ status: 201, description: 'Categoría creada exitosamente.' })
  async create(@Body() createCategoriaDto: CreateCategoriaDto) {
    return this.categoriasService.create(createCategoriaDto);
  }

  @Get()
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.CUENTADANTE, Rol.AUDITOR)
  @ApiOperation({ summary: 'Listar categorías activas con filtro opcional por tipo de bien' })
  @ApiQuery({ name: 'tipoBien', enum: TipoBien, required: false })
  @ApiResponse({ status: 200, description: 'Listado de categorías.' })
  async findAll(@Query('tipoBien') tipoBien?: TipoBien) {
    return this.categoriasService.findAll(tipoBien);
  }

  @Get(':id')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.CUENTADANTE, Rol.AUDITOR)
  @ApiOperation({ summary: 'Consultar detalle de una categoría por ID' })
  @ApiResponse({ status: 200, description: 'Categoría encontrada.' })
  @ApiResponse({ status: 404, description: 'Categoría no encontrada.' })
  async findOne(@Param('id') id: string) {
    return this.categoriasService.findOne(id);
  }

  @Patch(':id')
  @Roles(Rol.SUPER_ADMIN)
  @ApiOperation({ summary: 'Modificar categoría (Solo SUPER_ADMIN)' })
  @ApiResponse({ status: 200, description: 'Categoría modificada.' })
  async update(@Param('id') id: string, @Body() updateCategoriaDto: UpdateCategoriaDto) {
    return this.categoriasService.update(id, updateCategoriaDto);
  }
}
