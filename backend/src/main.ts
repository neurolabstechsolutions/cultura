import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  // 1. Prefijo Global de la API
  app.setGlobalPrefix('api/v1', {
    exclude: ['health'],
  });

  // 2. Validación Estricta de DTOs en todas las entradas HTTP
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // 3. Configuración de CORS
  const allowedOrigin = process.env.CORS_ORIGIN || 'http://localhost:3000';
  app.enableCors({
    origin: [allowedOrigin, 'http://localhost:3000', 'http://127.0.0.1:3000'],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // 4. Documentación OpenAPI 3.0 (Swagger)
  const swaggerConfig = new DocumentBuilder()
    .setTitle('API de Gestión de Inventario - Secretaría de Cultura')
    .setDescription(
      'Documentación técnica y endpoints del Sistema de Control de Activos, Cuentadantes, Bienes Culturales, Actas y Auditoría.',
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Ingrese el Access Token JWT obtenido en /api/v1/auth/login',
        in: 'header',
      },
      'bearer',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    customSiteTitle: 'Swagger - Inventario Cultura',
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  const port = process.env.PORT || 4000;
  await app.listen(port);
  logger.log(`🚀 Servidor ejecutándose en: http://localhost:${port}/api/v1`);
  logger.log(`📚 Documentación Swagger disponible en: http://localhost:${port}/api/docs`);
  logger.log(`🩺 Health check disponible en: http://localhost:${port}/health`);
}

bootstrap();
