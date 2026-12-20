import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { TipoBien } from '@prisma/client';

export class CreateCategoriaDto {
  @ApiProperty({ example: 'Instrumentos de Cuerda Frotada', description: 'Nombre de la categoría' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre de la categoría es obligatorio.' })
  nombre!: string;

  @ApiPropertyOptional({ example: 'Violines, violas y chelos para la orquesta juvenil' })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiProperty({ enum: TipoBien, example: TipoBien.DEVOLUTIVO, description: 'Naturaleza normativa del bien' })
  @IsEnum(TipoBien, { message: 'El tipo_bien debe ser DEVOLUTIVO, CONSUMO o CULTURAL.' })
  tipoBien!: TipoBien;

  @ApiPropertyOptional({ example: 120, description: 'Vida útil estimada en meses para depreciación' })
  @IsOptional()
  @IsInt()
  @Min(0)
  vidaUtilMeses?: number;

  @ApiPropertyOptional({ example: '167001', description: 'Código contable institucional' })
  @IsOptional()
  @IsString()
  codigoContable?: string;
}
