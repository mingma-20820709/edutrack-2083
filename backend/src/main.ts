
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';

import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  app.enableShutdownHooks();

  const config = app.get(ConfigService);

  app.setGlobalPrefix('api');

  const frontendUrl = config.get<string>('FRONTEND_URL');

  app.enableCors({
    origin: [
      'http://localhost:5173',
      'http://localhost:4173',
      ...(frontendUrl ? [frontendUrl] : []),
    ],
    methods: [
      'GET',
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
      'OPTIONS',
    ],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('EduTrack API')
    .setDescription(
      'School Student Assessment and Performance Management System',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(
    app,
    swaggerConfig,
  );

  SwaggerModule.setup(
    'api/docs',
    app,
    document,
  );

  const port = config.get<number>('PORT', 3000);

  await app.listen(port, '0.0.0.0');

  console.log('-----------------------------------');
  console.log('       EDUTRACK BACKEND');
  console.log('-----------------------------------');
  console.log(`API: http://localhost:${port}/api`);
  console.log(`Health: http://localhost:${port}/api/health`);
  console.log(`Swagger: http://localhost:${port}/api/docs`);
  console.log('-----------------------------------');
}

bootstrap();
