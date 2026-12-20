import { Rol } from '@prisma/client';

export interface JwtPayload {
  sub: string;
  email: string;
  rol: Rol;
  nombreCompleto: string;
  iat?: number;
  exp?: number;
}

export interface UserFromJwt {
  id: string;
  email: string;
  rol: Rol;
  nombreCompleto: string;
}
