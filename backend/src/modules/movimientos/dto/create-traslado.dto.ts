import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class CreateTrasladoDto {
  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440001',
    description: 'UUID de la sede receptora a donde se trasladan los bienes',
  })
  @IsUUID('4', { message: 'El sedeDestinoId debe ser un UUID válido.' })
  @IsNotEmpty({ message: 'La sede de destino es obligatoria.' })
  sedeDestinoId!: string;

  @ApiPropertyOptional({
    example: '550e8400-e29b-41d4-a716-446655440002',
    description: 'UUID del cuentadante que recibe la custodia (opcional si va a bodega)',
  })
  @IsOptional()
  @IsUUID('4')
  usuarioRecibeId?: string;

  @ApiProperty({
    example: [
      '550e8400-e29b-41d4-a716-446655440010',
      '550e8400-e29b-41d4-a716-446655440011',
    ],
    description: 'Lista de UUIDs de los bienes a trasladar',
  })
  @IsArray({ message: 'bienesIds debe ser un arreglo de identificadores.' })
  @ArrayMinSize(1, { message: 'Debe incluir al menos un bien para el traslado.' })
  @IsUUID('4', { each: true, message: 'Cada identificador de bien debe ser un UUID válido.' })
  bienesIds!: string[];

  @ApiPropertyOptional({
    example: 'Dotación inicial para la sala de ensayos de la Escuela de Música Norte',
    description: 'Motivo o justificación del traslado',
  })
  @IsOptional()
  @IsString()
  motivo?: string;

  @ApiPropertyOptional({
    example: 'Se entregan con sus respectivos cables de conexión y estuches',
    description: 'Observaciones generales del movimiento',
  })
  @IsOptional()
  @IsString()
  observaciones?: string;
}
