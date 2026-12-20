import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateSedeDto } from './dto/create-sede.dto';
import { UpdateSedeDto } from './dto/update-sede.dto';

@Injectable()
export class SedesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createSedeDto: CreateSedeDto) {
    const existing = await this.prisma.sede.findUnique({
      where: { codigo: createSedeDto.codigo.trim().toUpperCase() },
    });

    if (existing) {
      throw new ConflictException(`Ya existe una sede registrada con el código ${createSedeDto.codigo}`);
    }

    return this.prisma.sede.create({
      data: {
        nombre: createSedeDto.nombre.trim(),
        codigo: createSedeDto.codigo.trim().toUpperCase(),
        direccion: createSedeDto.direccion,
        telefono: createSedeDto.telefono,
        responsableNombre: createSedeDto.responsableNombre,
      },
    });
  }

  async findAll(includeInactive: boolean = false) {
    const where: any = {};
    if (!includeInactive) {
      where.isActive = true;
    }

    return this.prisma.sede.findMany({
      where,
      orderBy: { nombre: 'asc' },
      include: {
        _count: {
          select: { bienes: true },
        },
      },
    });
  }

  async findOne(id: string) {
    const sede = await this.prisma.sede.findUnique({
      where: { id },
      include: {
        _count: {
          select: { bienes: true },
        },
      },
    });

    if (!sede) {
      throw new NotFoundException('La sede solicitada no existe.');
    }

    return sede;
  }

  async update(id: string, updateSedeDto: UpdateSedeDto) {
    const sede = await this.findOne(id);

    // Regla de Negocio: No desactivar sede con bienes activos
    if (updateSedeDto.isActive === false && sede._count.bienes > 0) {
      throw new BadRequestException(
        `No se puede desactivar la sede: existen ${sede._count.bienes} bienes activos asignados en ella. Reubíquelos primero.`,
      );
    }

    return this.prisma.sede.update({
      where: { id },
      data: updateSedeDto,
    });
  }

  async remove(id: string) {
    const sede = await this.findOne(id);

    if (sede._count.bienes > 0) {
      throw new BadRequestException(
        `No se puede eliminar la sede: tiene ${sede._count.bienes} bienes vinculados en el histórico.`,
      );
    }

    // Soft delete
    return this.prisma.sede.delete({
      where: { id },
    });
  }
}
