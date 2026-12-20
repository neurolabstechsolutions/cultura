import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class CreatePrestamoDto {
  @ApiProperty({
    example: [
      '550e8400-e29b-41d4-a716-446655440010',
      '550e8400-e29b-41d4-a716-446655440011',
    ],
    description: 'Lista de UUIDs de los bienes prestados',
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'Debe incluir al menos un bien para el préstamo.' })
  @IsUUID('4', { each: true })
  bienesIds!: string[];

  @ApiProperty({
    example: 'Andrés Felipe Caicedo',
    description: 'Nombre completo del solicitante o responsable externo',
  })
  @IsString()
  @IsNotEmpty({ message: 'El nombre del solicitante externo es obligatorio.' })
  externoNombre!: string;

  @ApiProperty({
    example: '1098765432',
    description: 'Cédula de ciudadanía o documento de identidad del solicitante',
  })
  @IsString()
  @IsNotEmpty({ message: 'El documento del solicitante es obligatorio.' })
  externoDocumento!: string;

  @ApiPropertyOptional({
    example: '3157891234',
    description: 'Teléfono de contacto del solicitante',
  })
  @IsOptional()
  @IsString()
  externoTelefono?: string;

  @ApiProperty({
    example: 'XII Festival de Teatro Callejero y Comparsas Comunitarias',
    description: 'Evento cultural o motivo del préstamo',
  })
  @IsString()
  @IsNotEmpty({ message: 'El evento o motivo del préstamo es obligatorio.' })
  eventoMotivo!: string;

  @ApiProperty({
    example: '2026-08-25T18:00:00Z',
    description: 'Fecha y hora límite de retorno improrrogable',
  })
  @IsDateString({}, { message: 'La fecha límite de devolución debe tener formato ISO válido.' })
  @IsNotEmpty({ message: 'La fecha límite de devolución es obligatoria.' })
  fechaLimiteDevolucion!: string;

  @ApiPropertyOptional({
    example: 'Se entrega bajo compromiso escrito de custodia y retorno en óptimas condiciones',
    description: 'Observaciones generales del préstamo',
  })
  @IsOptional()
  @IsString()
  observaciones?: string;
}
