import multipart from '@fastify/multipart';
import { UnprocessableEntityException, ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './lib/filters/http-exception.filter';

async function bootstrap() {
  // const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter(), {
    bufferLogs: true,
    rawBody: true,
  });

  const config = new DocumentBuilder()
    .setTitle('Chow')
    .setDescription('Chow API')
    .setVersion('v1')
    .addTag('API')
    .addServer('/v1')
    .addBearerAuth()
    .addApiKey({ type: 'apiKey', name: 'x-api-key', in: 'header' }, 'x-api-key')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  app.use(helmet());
  app.useLogger(app.get(Logger));
  app.register(multipart);
  app.enableVersioning({
    defaultVersion: '1',
    type: VersioningType.URI,
  });
  app.enableCors();
  app.useGlobalPipes(
    new ValidationPipe({
      exceptionFactory: (errors) =>
        new UnprocessableEntityException({
          message: 'Validation failed',
          response: errors.reduce((acc, error) => ({ ...acc, [error.property]: Object(error.constraints) }), {}),
        }),
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter(app.get(Logger)));

  await app.listen(8080, '0.0.0.0', (err, address) => {
    if (err) {
      console.error({ err }, 'Error starting server');
      process.exit(1);
    }
    console.log({ address }, 'Server started');
  });
}

process.on('uncaughtException', (err) => {
  console.error({ err }, 'uncaughtException');
  process.exit(1);
});

bootstrap();
