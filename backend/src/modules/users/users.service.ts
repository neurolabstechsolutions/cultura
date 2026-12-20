import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createUserDto: CreateUserDto) {
    const existingEmail = await this.prisma.usuario.findUnique({
      where: { email: createUserDto.email.toLowerCase().trim() },
    });
    if (existingEmail) {
      throw new ConflictException('Ya existe un usuario registrado con este correo electrónico.');
    }

    const existingDoc = await this.prisma.usuario.findUnique({
      where: { numeroDocumento: createUserDto.numeroDocumento.trim() },
    });
    if (existingDoc) {
      throw new ConflictException('Ya existe un usuario registrado con este número de documento.');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(createUserDto.password, salt);

    const user = await this.prisma.usuario.create({
      data: {
        numeroDocumento: createUserDto.numeroDocumento.trim(),
        nombreCompleto: createUserDto.nombreCompleto.trim(),
        email: createUserDto.email.toLowerCase().trim(),
        passwordHash,
        telefono: createUserDto.telefono,
        cargo: createUserDto.cargo,
        dependencia: createUserDto.dependencia,
        rol: createUserDto.rol,
      },
      select: {
        id: true,
        numeroDocumento: true,
        nombreCompleto: true,
        email: true,
        telefono: true,
        cargo: true,
        dependencia: true,
        rol: true,
        isActive: true,
        createdAt: true,
      },
    });

    return user;
  }

  async findAll(page: number = 1, limit: number = 20, search?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};

    if (search) {
      where.OR = [
        { nombreCompleto: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { numeroDocumento: { contains: search } },
      ];
    }

    const [total, users] = await Promise.all([
      this.prisma.usuario.count({ where }),
      this.prisma.usuario.findMany({
        where,
        skip,
        take: limit,
        orderBy: { nombreCompleto: 'asc' },
        select: {
          id: true,
          numeroDocumento: true,
          nombreCompleto: true,
          email: true,
          telefono: true,
          cargo: true,
          dependencia: true,
          rol: true,
          isActive: true,
          createdAt: true,
        },
      }),
    ]);

    return {
      data: users,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const user = await this.prisma.usuario.findUnique({
      where: { id },
      select: {
        id: true,
        numeroDocumento: true,
        nombreCompleto: true,
        email: true,
        telefono: true,
        cargo: true,
        dependencia: true,
        rol: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('El usuario solicitado no existe.');
    }

    return user;
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    await this.findOne(id);

    const data: any = { ...updateUserDto };
    if (updateUserDto.password) {
      const salt = await bcrypt.genSalt(10);
      data.passwordHash = await bcrypt.hash(updateUserDto.password, salt);
      delete data.password;
    }

    const updatedUser = await this.prisma.usuario.update({
      where: { id },
      data,
      select: {
        id: true,
        numeroDocumento: true,
        nombreCompleto: true,
        email: true,
        telefono: true,
        cargo: true,
        dependencia: true,
        rol: true,
        isActive: true,
        updatedAt: true,
      },
    });

    return updatedUser;
  }

  async remove(id: string) {
    await this.findOne(id);
    // Aplicar soft delete
    return this.prisma.usuario.delete({
      where: { id },
    });
  }
}
