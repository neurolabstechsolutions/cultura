import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateSedeDto {
  @ApiProperty({ example: 'Casa de la Cultura Comuna 5', description: 'Nombre oficial de la sede' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre de la sede es obligatorio.' })
  nombre!: string;

  @ApiProperty({ example: 'SEDE-CC-05', description: 'Código único administrativo de la sede' })
  @IsString()
  @IsNotEmpty({ message: 'El código de la sede es obligatorio.' })
  codigo!: string;

  @ApiPropertyOptional({ example: 'Calle 50 # 12-30', description: 'Dirección física' })
  @IsOptional()
  @IsString()
  direccion?: string;

  @ApiPropertyOptional({ example: '6067891234', description: 'Teléfono de contacto' })
  @IsOptional()
  @IsString()
  telefono?: string;

  @ApiPropertyOptional({ example: 'Lic. Claudia Patricia Restrepo', description: 'Responsable de la sede' })
  @IsOptional()
  @IsString()
  responsableNombre?: string;
}
