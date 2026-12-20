import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export class SolicitarBajaDto {
  @ApiProperty({
    description: 'UUID del bien para el cual se solicita la baja de inventario',
    example: 'd3b07384-d113-4a6c-94ee-989f5bc3a76e',
  })
  @IsUUID()
  @IsNotEmpty()
  bienId!: string;

  @ApiProperty({
    description: 'Motivo y justificación detallada de la solicitud de baja (daño irreparable, obsolescencia, hurto)',
    example: 'Amplificador de guitarra con circuito principal quemado y sulfatado. Reparación técnica inviable económicamente.',
  })
  @IsString()
  @MinLength(10, { message: 'El motivo de la baja debe tener al menos 10 caracteres' })
  @IsNotEmpty()
  motivo!: string;

  @ApiPropertyOptional({
    description: 'Concepto técnico pericial emitido por técnico o luthier',
    example: 'Diagnóstico técnico N° 2026-045: transformador primario abierto y tarjeta de potencia quemada.',
  })
  @IsString()
  @IsOptional()
  conceptoTecnicoTexto?: string;

  @ApiPropertyOptional({
    description: 'URL de soporte documental en storage (dictamen técnico PDF, denuncia de fiscalía)',
    example: 'http://localhost:9010/cultura-activos-multimedia/bajas/concepto-tecnico-2026.pdf',
  })
  @IsString()
  @IsOptional()
  soporteDocumentoUrl?: string;
}
