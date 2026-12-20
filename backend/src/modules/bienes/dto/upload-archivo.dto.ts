import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { TipoArchivo } from '@prisma/client';

export class UploadArchivoDto {
  @ApiProperty({
    enum: TipoArchivo,
    example: TipoArchivo.FOTO,
    description: 'Tipo de documento adjunto (FOTO, FACTURA, MANUAL, CONCEPTO_TECNICO, OTRO)',
  })
  @IsEnum(TipoArchivo, { message: 'El tipo de archivo no es válido.' })
  @IsNotEmpty({ message: 'El tipo de archivo es obligatorio.' })
  tipoArchivo!: TipoArchivo;
}
