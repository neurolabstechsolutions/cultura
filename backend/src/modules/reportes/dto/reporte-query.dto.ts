import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { EstadoFisico, EstadoOperativo, TipoBien } from '@prisma/client';

export class ReporteQueryDto {
  @ApiPropertyOptional({
    description: 'Formato de salida del reporte',
    enum: ['json', 'excel'],
    default: 'json',
  })
  @IsEnum(['json', 'excel'])
  @IsOptional()
  formato?: 'json' | 'excel' = 'json';

  @ApiPropertyOptional({ description: 'Filtrar por sede geográfica o casa de cultura' })
  @IsUUID()
  @IsOptional()
  sedeId?: string;

  @ApiPropertyOptional({ description: 'Filtrar por categoría del catálogo' })
  @IsUUID()
  @IsOptional()
  categoriaId?: string;

  @ApiPropertyOptional({ description: 'Filtrar por clasificación tripartita (DEVOLUTIVO, CONSUMO, CULTURAL)', enum: TipoBien })
  @IsEnum(TipoBien)
  @IsOptional()
  tipoBien?: TipoBien;

  @ApiPropertyOptional({ description: 'Filtrar por condición física', enum: EstadoFisico })
  @IsEnum(EstadoFisico)
  @IsOptional()
  estadoFisico?: EstadoFisico;

  @ApiPropertyOptional({ description: 'Filtrar por estado operativo', enum: EstadoOperativo })
  @IsEnum(EstadoOperativo)
  @IsOptional()
  estadoOperativo?: EstadoOperativo;

  @ApiPropertyOptional({ description: 'Búsqueda libre por texto' })
  @IsString()
  @IsOptional()
  search?: string;
}
