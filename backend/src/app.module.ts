import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { PrismaModule } from './database/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { SedesModule } from './modules/sedes/sedes.module';
import { CategoriasModule } from './modules/categorias/categorias.module';
import { StorageModule } from './modules/storage/storage.module';
import { BienesModule } from './modules/bienes/bienes.module';
import { MovimientosModule } from './modules/movimientos/movimientos.module';
import { AuditModule } from './modules/audit/audit.module';
import { BajasModule } from './modules/bajas/bajas.module';
import { PazYSalvoModule } from './modules/paz-y-salvo/paz-y-salvo.module';
import { ReportesModule } from './modules/reportes/reportes.module';
import { MigracionModule } from './modules/migracion/migracion.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { AuditInterceptor } from './common/interceptors/audit.interceptor';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { AppController } from './app.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    AuditModule,
    StorageModule,
    BienesModule,
    MovimientosModule,
    BajasModule,
    PazYSalvoModule,
    ReportesModule,
    MigracionModule,
    AuthModule,
    UsersModule,
    SedesModule,
    CategoriasModule,
  ],
  controllers: [AppController],
  providers: [
    // 1. Guard Global JWT (todas las rutas protegidas salvo @Public())
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    // 2. Guard Global RBAC (valida roles si está presente @Roles())
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    // 3. Interceptor Global de Auditoría (captura mutaciones en audit_logs)
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditInterceptor,
    },
    // 4. Filtro Global de Excepciones HTTP
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule {}
