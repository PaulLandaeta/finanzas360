import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { DomainExceptionFilter } from './presentation/common/domain-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  // Cabeceras HTTP seguras (Constitución §V). API JSON: sin CSP que rompa nada.
  app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.setGlobalPrefix('api/v1');
  // CORS para el frontend (dev: localhost:5173; producción: configurable por env).
  app.enableCors({
    origin: process.env.CORS_ORIGIN ?? ['http://localhost:5173', 'http://localhost:8080'],
  });
  // Validación/sanitización de toda entrada en el límite (Constitución §V).
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  // Forma de error uniforme y mapeo de errores de dominio.
  app.useGlobalFilters(new DomainExceptionFilter());
  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
}

void bootstrap();
