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
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Rol } from '@prisma/client';

@ApiTags('Usuarios y Cuentadantes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('usuarios')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @Roles(Rol.SUPER_ADMIN)
  @ApiOperation({ summary: 'Crear nuevo usuario institucional (Solo SUPER_ADMIN)' })
  @ApiResponse({ status: 201, description: 'Usuario creado exitosamente.' })
  @ApiResponse({ status: 409, description: 'Documento o email ya registrado.' })
  async create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get()
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.AUDITOR)
  @ApiOperation({ summary: 'Listar usuarios registrados con paginación' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'search', required: false })
  @ApiResponse({ status: 200, description: 'Listado de usuarios.' })
  async findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '20',
    @Query('search') search?: string,
  ) {
    return this.usersService.findAll(Number(page), Number(limit), search);
  }

  @Get(':id')
  @Roles(Rol.SUPER_ADMIN, Rol.ALMACENISTA, Rol.AUDITOR)
  @ApiOperation({ summary: 'Consultar detalle de un usuario por UUID' })
  @ApiResponse({ status: 200, description: 'Usuario encontrado.' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado.' })
  async findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @Roles(Rol.SUPER_ADMIN)
  @ApiOperation({ summary: 'Modificar datos de un usuario (Solo SUPER_ADMIN)' })
  @ApiResponse({ status: 200, description: 'Usuario modificado.' })
  async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(':id')
  @Roles(Rol.SUPER_ADMIN)
  @ApiOperation({ summary: 'Desactivar usuario mediante borrado lógico (Solo SUPER_ADMIN)' })
  @ApiResponse({ status: 200, description: 'Usuario marcado como borrado lógicamente.' })
  async remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
