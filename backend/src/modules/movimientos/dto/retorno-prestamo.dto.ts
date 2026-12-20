import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { EstadoFisico } from '@prisma/client';

export class ItemRetornoDto {
  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440010',
    description: 'UUID del bien devuelto',
  })
  @IsUUID('4')
  @IsNotEmpty()
  bienId!: string;

  @ApiProperty({
    enum: EstadoFisico,
    example: EstadoFisico.BUENO,
    description: 'Estado físico del bien tras la inspección de retorno',
  })
  @IsEnum(EstadoFisico, { message: 'El estado físico debe ser válido.' })
  estadoFisico!: EstadoFisico;

  @ApiPropertyOptional({
    example: 'Presenta desgaste leve en bordes o rejilla de micrófono con abolladura',
    description: 'Novedad o detalle específico detectado en la inspección física',
  })
  @IsOptional()
  @IsString()
  observacionIndividual?: string;
}

export class RetornoPrestamoDto {
  @ApiProperty({
    type: [ItemRetornoDto],
    description: 'Lista de bienes inspeccionados en la entrega de retorno',
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'Debe incluir al menos un bien para procesar el retorno.' })
  @ValidateNested({ each: true })
  @Type(() => ItemRetornoDto)
  items!: ItemRetornoDto[];

  @ApiPropertyOptional({
    example: 'Reintegro formal de equipos utilizados en el Festival de Teatro',
    description: 'Observaciones generales del cierre del préstamo',
  })
  @IsOptional()
  @IsString()
  observaciones?: string;
}
