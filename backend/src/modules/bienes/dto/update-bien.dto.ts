import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { EstadoFisico, EstadoOperativo } from '@prisma/client';
import { FichaCulturalDto } from './create-bien.dto';

export class UpdateBienDto {
  @ApiPropertyOptional({ example: 'Saxofón Alto Eb Custom Serie II' })
  @IsOptional()
  @IsString()
  nombre?: string;

  @ApiPropertyOptional({ example: 'Saxofón profesional laqueado dorado con estuche rígido y accesorios completos' })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ example: 'Yamaha' })
  @IsOptional()
  @IsString()
  marca?: string;

  @ApiPropertyOptional({ example: 'YAS-62III' })
  @IsOptional()
  @IsString()
  modelo?: string;

  @ApiPropertyOptional({ example: 'YAM-SAX-90812' })
  @IsOptional()
  @IsString()
  serialFabricante?: string;

  @ApiPropertyOptional({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsOptional()
  @IsUUID('4')
  categoriaId?: string;

  @ApiPropertyOptional({ example: '550e8400-e29b-41d4-a716-446655440001' })
  @IsOptional()
  @IsUUID('4')
  sedeActualId?: string;

  @ApiPropertyOptional({ example: '550e8400-e29b-41d4-a716-446655440002' })
  @IsOptional()
  @IsUUID('4')
  cuentadanteActualId?: string;

  @ApiPropertyOptional({ enum: EstadoFisico, example: EstadoFisico.BUENO })
  @IsOptional()
  @IsEnum(EstadoFisico)
  estadoFisico?: EstadoFisico;

  @ApiPropertyOptional({ enum: EstadoOperativo, example: EstadoOperativo.ASIGNADO })
  @IsOptional()
  @IsEnum(EstadoOperativo)
  estadoOperativo?: EstadoOperativo;

  @ApiPropertyOptional({ example: 8500000.0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  valorAdquisicion?: number;

  @ApiPropertyOptional({ example: 0.0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  valorResidual?: number;

  @ApiPropertyOptional({ example: '2026-03-15' })
  @IsOptional()
  @IsDateString()
  fechaAdquisicion?: string;

  @ApiPropertyOptional({ example: 'FACT-90812' })
  @IsOptional()
  @IsString()
  numeroFacturaContrato?: string;

  @ApiPropertyOptional({ example: 'Instrumentos Musicales de Colombia S.A.S.' })
  @IsOptional()
  @IsString()
  proveedorNombre?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  cantidadStock?: number;

  @ApiPropertyOptional({ type: FichaCulturalDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => FichaCulturalDto)
  fichaCultural?: FichaCulturalDto;
}
