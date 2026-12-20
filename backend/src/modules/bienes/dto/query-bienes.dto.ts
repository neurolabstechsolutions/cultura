import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { EstadoFisico, EstadoOperativo, TipoBien } from '@prisma/client';

export class QueryBienesDto {
  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ example: 20, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number = 20;

  @ApiPropertyOptional({ description: 'Término de búsqueda (placa, serial, nombre, marca)' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Filtrar por sede actual (UUID)' })
  @IsOptional()
  @IsUUID('4')
  sedeId?: string;

  @ApiPropertyOptional({ description: 'Filtrar por categoría (UUID)' })
  @IsOptional()
  @IsUUID('4')
  categoriaId?: string;

  @ApiPropertyOptional({ description: 'Filtrar por cuentadante actual (UUID)' })
  @IsOptional()
  @IsUUID('4')
  cuentadanteId?: string;

  @ApiPropertyOptional({ enum: TipoBien, description: 'DEVOLUTIVO, CONSUMO o CULTURAL' })
  @IsOptional()
  @IsEnum(TipoBien)
  tipoBien?: TipoBien;

  @ApiPropertyOptional({ enum: EstadoFisico })
  @IsOptional()
  @IsEnum(EstadoFisico)
  estadoFisico?: EstadoFisico;

  @ApiPropertyOptional({ enum: EstadoOperativo })
  @IsOptional()
  @IsEnum(EstadoOperativo)
  estadoOperativo?: EstadoOperativo;
}
