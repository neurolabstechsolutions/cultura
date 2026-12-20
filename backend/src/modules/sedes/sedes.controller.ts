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
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { SedesService } from './sedes.service';
import { CreateSedeDto } from './dto/create-sede.dto';
import { UpdateSedeDto } from './dto/update-sede.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Rol } from '@prisma/client';

@ApiTags('Sedes y Casas de Cultura')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('sedes')
export class SedesController {
  constructor(private readonly sedesService: SedesService) {}

  @Post()
  @Roles(Rol.SUPER_ADMIN)
  @ApiOperation({ summary: 'Crear nueva sede territorial (Solo SUPER_ADMIN)' })
  @ApiResponse({ status: 201, description: 'Sede creada exitosamente.' })
  @ApiResponse({ status: 409, description: 'Código de sede ya registrado.' })
  async create(@Body() createSedeDto: CreateSedeDto) {
    return this.sedesService.create(createSedeDto);
  }

  @Get()
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.CUENTADANTE, Rol.AUDITOR)
  @ApiOperation({ summary: 'Listar todas las sedes y casas de cultura activas' })
  @ApiQuery({ name: 'includeInactive', required: false, type: Boolean })
  @ApiResponse({ status: 200, description: 'Listado de sedes con conteo de bienes.' })
  async findAll(@Query('includeInactive') includeInactive?: string) {
    return this.sedesService.findAll(includeInactive === 'true');
  }

  @Get(':id')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.CUENTADANTE, Rol.AUDITOR)
  @ApiOperation({ summary: 'Consultar detalle de una sede por ID' })
  @ApiResponse({ status: 200, description: 'Sede encontrada.' })
  @ApiResponse({ status: 404, description: 'Sede no encontrada.' })
  async findOne(@Param('id') id: string) {
    return this.sedesService.findOne(id);
  }

  @Patch(':id')
  @Roles(Rol.SUPER_ADMIN)
  @ApiOperation({ summary: 'Modificar datos de una sede (Solo SUPER_ADMIN)' })
  @ApiResponse({ status: 200, description: 'Sede actualizada.' })
  @ApiResponse({ status: 400, description: 'No se puede desactivar si tiene bienes.' })
  async update(@Param('id') id: string, @Body() updateSedeDto: UpdateSedeDto) {
    return this.sedesService.update(id, updateSedeDto);
  }

  @Delete(':id')
  @Roles(Rol.SUPER_ADMIN)
  @ApiOperation({ summary: 'Desactivar sede lógicamente (Solo SUPER_ADMIN)' })
  @ApiResponse({ status: 200, description: 'Sede eliminada lógicamente.' })
  async remove(@Param('id') id: string) {
    return this.sedesService.remove(id);
  }
}
