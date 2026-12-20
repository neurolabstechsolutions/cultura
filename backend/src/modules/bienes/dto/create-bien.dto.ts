import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { EstadoFisico, EstadoOperativo } from '@prisma/client';

export class FichaCulturalDto {
  @ApiProperty({ example: 'Maestro Rodrigo Arenas Betancourt' })
  @IsString()
  @IsNotEmpty()
  autor!: string;

  @ApiProperty({ example: 'Fundición en bronce a la cera perdida' })
  @IsString()
  @IsNotEmpty()
  tecnica!: string;

  @ApiPropertyOptional({ example: '185 x 90 x 75 cm' })
  @IsOptional()
  @IsString()
  dimensiones?: string;

  @ApiPropertyOptional({ example: '1974' })
  @IsOptional()
  @IsString()
  anioCreacion?: string;

  @ApiProperty({ example: 'BUENO', description: 'Condición de conservación patrimonial' })
  @IsString()
  @IsNotEmpty()
  estadoConservacion!: string;

  @ApiPropertyOptional({ example: 85000000.0, description: 'Avalúo pericial o histórico' })
  @IsOptional()
  @IsNumber()
  avaluoHistorico?: number;

  @ApiPropertyOptional({ example: 'Escultura Monumental Mueble' })
  @IsOptional()
  @IsString()
  tipoPatrimonio?: string;

  @ApiPropertyOptional({ example: 'Conservar bajo sombra y lubricar pátina semestralmente' })
  @IsOptional()
  @IsString()
  observacionesConservacion?: string;
}

export class CreateBienDto {
  @ApiProperty({ example: 'Saxofón Alto Eb Custom', description: 'Nombre del activo' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre del bien es obligatorio.' })
  nombre!: string;

  @ApiPropertyOptional({ example: 'Saxofón profesional laqueado dorado con estuche rígido y boquilla 4C' })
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

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000', description: 'UUID de la categoría' })
  @IsUUID('4', { message: 'El categoriaId debe ser un UUID válido.' })
  @IsNotEmpty()
  categoriaId!: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440001', description: 'UUID de la sede actual' })
  @IsUUID('4', { message: 'El sedeActualId debe ser un UUID válido.' })
  @IsNotEmpty()
  sedeActualId!: string;

  @ApiPropertyOptional({ example: '550e8400-e29b-41d4-a716-446655440002', description: 'UUID del cuentadante responsable (opcional si queda en almacén)' })
  @IsOptional()
  @IsUUID('4')
  cuentadanteActualId?: string;

  @ApiProperty({ enum: EstadoFisico, example: EstadoFisico.EXCELENTE })
  @IsEnum(EstadoFisico, { message: 'El estado físico no es válido.' })
  estadoFisico!: EstadoFisico;

  @ApiPropertyOptional({ enum: EstadoOperativo, example: EstadoOperativo.DISPONIBLE })
  @IsOptional()
  @IsEnum(EstadoOperativo)
  estadoOperativo?: EstadoOperativo;

  @ApiPropertyOptional({ example: 8500000.0, description: 'Valor de compra o avalúo inicial' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  valorAdquisicion?: number;

  @ApiPropertyOptional({ example: 0.0, description: 'Valor residual para depreciación' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  valorResidual?: number;

  @ApiProperty({ example: '2026-03-15', description: 'Fecha de compra o ingreso' })
  @IsDateString({}, { message: 'La fecha de adquisición debe ser una fecha ISO válida (YYYY-MM-DD).' })
  @IsNotEmpty()
  fechaAdquisicion!: string;

  @ApiPropertyOptional({ example: 'FACT-90812' })
  @IsOptional()
  @IsString()
  numeroFacturaContrato?: string;

  @ApiPropertyOptional({ example: 'Instrumentos Musicales de Colombia S.A.S.' })
  @IsOptional()
  @IsString()
  proveedorNombre?: string;

  @ApiPropertyOptional({ example: 1, description: 'Cantidad en stock (1 para devolutivos o culturales)' })
  @IsOptional()
  @IsInt()
  @Min(1)
  cantidadStock?: number;

  @ApiPropertyOptional({ type: FichaCulturalDto, description: 'Ficha técnica para obras de arte y patrimonio cultural' })
  @IsOptional()
  @ValidateNested()
  @Type(() => FichaCulturalDto)
  fichaCultural?: FichaCulturalDto;
}
