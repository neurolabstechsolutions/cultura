import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateCategoriaDto } from './dto/create-categoria.dto';
import { UpdateCategoriaDto } from './dto/update-categoria.dto';

@Injectable()
export class CategoriasService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createCategoriaDto: CreateCategoriaDto) {
    return this.prisma.categoria.create({
      data: {
        nombre: createCategoriaDto.nombre.trim(),
        descripcion: createCategoriaDto.descripcion,
        tipoBien: createCategoriaDto.tipoBien,
        vidaUtilMeses: createCategoriaDto.vidaUtilMeses || 0,
        codigoContable: createCategoriaDto.codigoContable,
      },
    });
  }

  async findAll(tipoBien?: any) {
    const where: any = { isActive: true };
    if (tipoBien) {
      where.tipoBien = tipoBien;
    }

    return this.prisma.categoria.findMany({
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
    const categoria = await this.prisma.categoria.findUnique({
      where: { id },
      include: {
        _count: {
          select: { bienes: true },
        },
      },
    });

    if (!categoria) {
      throw new NotFoundException('La categoría solicitada no existe.');
    }

    return categoria;
  }

  async update(id: string, updateCategoriaDto: UpdateCategoriaDto) {
    await this.findOne(id);
    return this.prisma.categoria.update({
      where: { id },
      data: updateCategoriaDto,
    });
  }
}
