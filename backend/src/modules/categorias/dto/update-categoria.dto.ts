import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { TipoBien } from '@prisma/client';

export class UpdateCategoriaDto {
  @ApiPropertyOptional({ example: 'Instrumentos de Cuerda Frotada y Pulsada' })
  @IsOptional()
  @IsString()
  nombre?: string;

  @ApiPropertyOptional({ example: 'Violines, violas, chelos, tiples y guitarras' })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ enum: TipoBien, example: TipoBien.DEVOLUTIVO })
  @IsOptional()
  @IsEnum(TipoBien)
  tipoBien?: TipoBien;

  @ApiPropertyOptional({ example: 120 })
  @IsOptional()
  @IsInt()
  @Min(0)
  vidaUtilMeses?: number;

  @ApiPropertyOptional({ example: '167001' })
  @IsOptional()
  @IsString()
  codigoContable?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
