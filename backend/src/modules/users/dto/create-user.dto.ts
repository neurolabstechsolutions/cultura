import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { Rol } from '@prisma/client';

export class CreateUserDto {
  @ApiProperty({ example: '1098765432', description: 'Número de documento de identidad' })
  @IsString({ message: 'El número de documento debe ser texto.' })
  @IsNotEmpty({ message: 'El número de documento es obligatorio.' })
  numeroDocumento!: string;

  @ApiProperty({ example: 'Andrea del Pilar Jiménez', description: 'Nombres y apellidos completos' })
  @IsString({ message: 'El nombre completo debe ser texto.' })
  @IsNotEmpty({ message: 'El nombre completo es obligatorio.' })
  nombreCompleto!: string;

  @ApiProperty({ example: 'andrea.jimenez@cultura.gov.co', description: 'Correo electrónico' })
  @IsEmail({}, { message: 'El correo debe tener formato válido.' })
  @IsNotEmpty({ message: 'El correo es obligatorio.' })
  email!: string;

  @ApiProperty({ example: 'ClaveSegura2026*', description: 'Contraseña inicial' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6, { message: 'La contraseña debe tener mínimo 6 caracteres.' })
  password!: string;

  @ApiPropertyOptional({ example: '3157891234', description: 'Teléfono de contacto' })
  @IsOptional()
  @IsString()
  telefono?: string;

  @ApiPropertyOptional({ example: 'Docente de Danzas Tradicionales', description: 'Cargo oficial' })
  @IsOptional()
  @IsString()
  cargo?: string;

  @ApiPropertyOptional({ example: 'Escuela de Artes Populares', description: 'Dependencia' })
  @IsOptional()
  @IsString()
  dependencia?: string;

  @ApiProperty({ enum: Rol, example: Rol.CUENTADANTE, description: 'Rol en el sistema RBAC' })
  @IsEnum(Rol, { message: 'El rol especificado no es válido.' })
  rol!: Rol;
}
