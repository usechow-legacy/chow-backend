require('newrelic');
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { NewrelicInterceptor } from './interceptors/newrelic.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(helmet());
  app.useLogger(app.get(Logger));
  app.enableVersioning({
    defaultVersion: '1',
    type: VersioningType.URI,
  });
  app.enableCors();
  app.useGlobalInterceptors(new NewrelicInterceptor());
  app.useGlobalPipes(new ValidationPipe());
  app.useGlobalInterceptors(new NewrelicInterceptor());
  await app.listen(8080);
}
bootstrap();
