import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class AprobarBajaDto {
  @ApiProperty({
    description: 'Número de acta de sesión del Comité de Bajas y Enajenaciones',
    example: 'ACTA-COMITE-BAJAS-2026-003',
  })
  @IsString()
  @MinLength(3)
  @IsNotEmpty()
  numeroActaComite!: string;

  @ApiProperty({
    description: 'Fecha de sesión del Comité de Bajas (ISO 8601)',
    example: '2026-11-20T10:00:00.000Z',
  })
  @IsDateString()
  @IsNotEmpty()
  fechaComite!: string;

  @ApiProperty({
    description: 'Lista de nombres y cargos de los miembros del Comité de Bajas participantes',
    example: [
      'Dra. María Carmenza Ortiz - Secretaria de Cultura',
      'Ing. Carlos Restrepo - Director de Control Interno',
      'Roberto Gómez - Almacenista General',
    ],
    type: [String],
  })
  @IsArray()
  @IsNotEmpty()
  miembrosComite!: string[];

  @ApiProperty({
    description: 'Destino o disposición final autorizada para el bien',
    example: 'Entrega a gestor ambiental certificado para disposición de residuos RAEE',
  })
  @IsString()
  @MinLength(5)
  @IsNotEmpty()
  disposicionFinal!: string;

  @ApiPropertyOptional({
    description: 'Observaciones institucionales o precisiones adicionales del comité',
    example: 'Se autoriza desmantelamiento previo de accesorios aprovechables.',
  })
  @IsString()
  @IsOptional()
  observaciones?: string;
}
