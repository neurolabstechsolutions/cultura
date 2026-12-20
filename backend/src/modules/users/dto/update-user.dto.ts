import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { Rol } from '@prisma/client';

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'Andrea del Pilar Jiménez' })
  @IsOptional()
  @IsString()
  nombreCompleto?: string;

  @ApiPropertyOptional({ example: 'andrea.jimenez@cultura.gov.co' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: 'NuevaClaveSegura2026*' })
  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string;

  @ApiPropertyOptional({ example: '3157891234' })
  @IsOptional()
  @IsString()
  telefono?: string;

  @ApiPropertyOptional({ example: 'Coordinadora de Formación' })
  @IsOptional()
  @IsString()
  cargo?: string;

  @ApiPropertyOptional({ example: 'Dirección de Patrimonio' })
  @IsOptional()
  @IsString()
  dependencia?: string;

  @ApiPropertyOptional({ enum: Rol, example: Rol.ALMACENISTA })
  @IsOptional()
  @IsEnum(Rol)
  rol?: Rol;
}
