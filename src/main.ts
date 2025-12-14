import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  // Use Winston logger
  app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));

  // Global prefix
  const apiPrefix = process.env.API_PREFIX || 'api/v1';
  app.setGlobalPrefix(apiPrefix);

  // Global validation pipe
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

  // Global interceptors and filters
  app.useGlobalInterceptors(new TransformInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());

  // CORS
  app.enableCors();

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('QA Intelligent Service API')
    .setDescription('Microservicio inteligente para automatización QA con IA')
    .setVersion('1.0')
    .addTag('jira', 'Integración con Jira')
    .addTag('github', 'Integración con GitHub')
    .addTag('test-cases', 'Generación de casos de prueba')
    .addTag('jira', 'Integración con Jira')
    .addTag('github', 'Integración con GitHub')
    .addTag('test-cases', 'Generación de casos de prueba')
    .addTag('knowledge', 'Gestión de conocimiento')
    .addTag('analysis', 'Análisis de código y cobertura')
    .addTag('reports', 'Reportes de calidad')
    .addTag('dashboard', 'Dashboard y métricas')
    .addTag('project-management', 'Gestión de proyecto')
    .addTag('traceability', 'Trazabilidad de requisitos')
    .addTag('regressions', 'Detección de regresiones')
    .addTag('health', 'Health checks y métricas')
    .addTag('webhooks', 'Webhooks para integraciones')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port);
  
  console.log(`Application is running on: http://localhost:${port}/${apiPrefix}`);
  console.log(`Swagger documentation: http://localhost:${port}/api/docs`);
}

bootstrap();

