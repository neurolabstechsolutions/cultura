import {
  Injectable,
  UnauthorizedException,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Inicio de sesión con validación de credenciales y protección contra fuerza bruta
   */
  async login(loginDto: LoginDto, ipAddress: string) {
    const { email, password } = loginDto;

    const user = await this.prisma.usuario.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user || !user.isActive || user.deletedAt) {
      throw new UnauthorizedException('Credenciales incorrectas o cuenta inactiva.');
    }

    // 1. Verificar si la cuenta se encuentra bloqueada por intentos fallidos
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutosRestantes = Math.ceil(
        (user.lockedUntil.getTime() - new Date().getTime()) / (1000 * 60),
      );
      this.logger.warn(
        `Intento de ingreso a cuenta bloqueada: ${email} desde IP ${ipAddress}. Restan ${minutosRestantes} min.`,
      );
      throw new HttpException(
        `Cuenta bloqueada temporalmente por seguridad debido a múltiples intentos fallidos. Intente de nuevo en ${minutosRestantes} minutos.`,
        423,
      );
    }

    // 2. Comparar contraseña con el hash
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      const newAttempts = user.failedLoginAttempts + 1;
      let lockedUntil: Date | null = null;

      // Si alcanza 5 intentos, bloquear por 30 minutos
      if (newAttempts >= 5) {
        lockedUntil = new Date(Date.now() + 30 * 60 * 1000);
        this.logger.warn(`Cuenta bloqueada por 5 intentos fallidos: ${email} desde IP ${ipAddress}`);
      }

      await this.prisma.usuario.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: newAttempts,
          lockedUntil,
        },
      });

      if (newAttempts >= 5) {
        throw new HttpException(
          'Cuenta bloqueada por seguridad tras 5 intentos fallidos. Intente nuevamente en 30 minutos.',
          423,
        );
      }

      const intentosRestantes = 5 - newAttempts;
      throw new UnauthorizedException(
        `Contraseña incorrecta. Le quedan ${intentosRestantes} intento(s) antes del bloqueo.`,
      );
    }

    // 3. Credenciales válidas: reiniciar contador de fallos si tenía
    if (user.failedLoginAttempts > 0 || user.lockedUntil) {
      await this.prisma.usuario.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
      });
    }

    // 4. Generar tokens JWT (Access Token + Refresh Token)
    const tokens = await this.generateTokens(user);

    this.logger.log(`Usuario autenticado exitosamente: ${email} [${user.rol}] desde IP ${ipAddress}`);

    return {
      message: 'Inicio de sesión exitoso.',
      usuario: {
        id: user.id,
        nombreCompleto: user.nombreCompleto,
        email: user.email,
        cargo: user.cargo,
        dependencia: user.dependencia,
        rol: user.rol,
      },
      tokens,
    };
  }

  /**
   * Renovación de Access Token mediante Refresh Token
   */
  async refreshToken(refreshToken: string) {
    try {
      const refreshSecret =
        this.configService.get<string>('JWT_REFRESH_SECRET') ||
        'cultura_secret_key_refresh_2026_super_secure_random_hash_1234567890!';

      const payload = this.jwtService.verify<JwtPayload>(refreshToken, {
        secret: refreshSecret,
      });

      const user = await this.prisma.usuario.findUnique({
        where: { id: payload.sub },
      });

      if (!user || !user.isActive || user.deletedAt) {
        throw new UnauthorizedException('Token de refresco inválido o usuario no disponible.');
      }

      const tokens = await this.generateTokens(user);
      return {
        message: 'Tokens renovados con éxito.',
        tokens,
      };
    } catch {
      throw new UnauthorizedException('El token de refresco es inválido o ha expirado.');
    }
  }

  /**
   * Generación de par de tokens JWT
   */
  private async generateTokens(user: { id: string; email: string; rol: any; nombreCompleto: string }) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      rol: user.rol,
      nombreCompleto: user.nombreCompleto,
    };

    const accessSecret =
      this.configService.get<string>('JWT_ACCESS_SECRET') ||
      'cultura_secret_key_access_2026_super_secure_random_hash_9876543210!';
    const accessExpiresIn = this.configService.get<string>('JWT_EXPIRES_IN') || '15m';

    const refreshSecret =
      this.configService.get<string>('JWT_REFRESH_SECRET') ||
      'cultura_secret_key_refresh_2026_super_secure_random_hash_1234567890!';
    const refreshExpiresIn = this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d';

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: accessSecret,
        expiresIn: accessExpiresIn,
      }),
      this.jwtService.signAsync(payload, {
        secret: refreshSecret,
        expiresIn: refreshExpiresIn,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: accessExpiresIn,
    };
  }
}
