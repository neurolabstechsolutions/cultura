import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshTokenDto {
  @ApiProperty({
    description: 'Refresh Token emitido previamente',
  })
  @IsString({ message: 'El refreshToken debe ser un texto válido.' })
  @IsNotEmpty({ message: 'El refreshToken es requerido.' })
  refreshToken!: string;
}
