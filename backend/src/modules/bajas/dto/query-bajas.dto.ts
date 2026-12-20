import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class QueryBajasDto {
  @ApiPropertyOptional({ description: 'Página actual', default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Límite de registros por página', default: 20 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number = 20;

  @ApiPropertyOptional({ description: 'Búsqueda por placa, serial o nombre del bien' })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ description: 'Filtro por ID de Sede' })
  @IsUUID()
  @IsOptional()
  sedeId?: string;

  @ApiPropertyOptional({ description: 'Filtro por ID de Categoría' })
  @IsUUID()
  @IsOptional()
  categoriaId?: string;
}
