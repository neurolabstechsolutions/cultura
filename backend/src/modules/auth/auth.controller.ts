import { Controller, Post, Body, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Request } from 'express';

@ApiTags('Autenticación y Sesiones')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Iniciar sesión institucional',
    description: 'Valida credenciales y emite tokens JWT. Bloquea la cuenta tras 5 intentos fallidos consecutivos.',
  })
  @ApiResponse({ status: 200, description: 'Inicio de sesión exitoso con tokens emitidos.' })
  @ApiResponse({ status: 401, description: 'Credenciales inválidas.' })
  @ApiResponse({ status: 423, description: 'Cuenta bloqueada temporalmente por fuerza bruta.' })
  async login(@Body() loginDto: LoginDto, @Req() req: Request) {
    const ip =
      req.headers['x-forwarded-for']?.toString().split(',')[0].trim() ||
      req.ip ||
      req.socket.remoteAddress ||
      '127.0.0.1';
    return this.authService.login(loginDto, ip);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Renovar par de tokens JWT',
    description: 'Permite obtener un nuevo Access Token presentando un Refresh Token válido.',
  })
  @ApiResponse({ status: 200, description: 'Tokens renovados correctamente.' })
  @ApiResponse({ status: 401, description: 'Token de refresco inválido o expirado.' })
  async refresh(@Body() refreshTokenDto: RefreshTokenDto) {
    return this.authService.refreshToken(refreshTokenDto.refreshToken);
  }
}
