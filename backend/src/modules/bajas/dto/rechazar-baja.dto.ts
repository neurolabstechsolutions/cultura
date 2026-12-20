import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { EstadoOperativo } from '@prisma/client';

export class RechazarBajaDto {
  @ApiProperty({
    description: 'Motivo y observaciones del rechazo de la solicitud de baja por parte del Comité',
    example: 'El activo puede ser reparado con presupuesto del contrato de mantenimiento preventivo N° 2026-10.',
  })
  @IsString()
  @MinLength(5)
  @IsNotEmpty()
  motivoRechazo!: string;

  @ApiPropertyOptional({
    description: 'Estado operativo al cual retornará el bien tras el rechazo',
    enum: [EstadoOperativo.DISPONIBLE, EstadoOperativo.ASIGNADO, EstadoOperativo.EN_MANTENIMIENTO],
    default: EstadoOperativo.DISPONIBLE,
  })
  @IsEnum([EstadoOperativo.DISPONIBLE, EstadoOperativo.ASIGNADO, EstadoOperativo.EN_MANTENIMIENTO])
  @IsOptional()
  estadoDestino?: EstadoOperativo;
}
