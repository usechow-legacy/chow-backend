require('newrelic');
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { NewrelicInterceptor } from './logger/newRelic.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(helmet());
  app.enableVersioning({
    defaultVersion: '1',
    type: VersioningType.URI,
  });
  app.enableCors();
  app.useGlobalInterceptors(new NewrelicInterceptor());
  app.useGlobalPipes(new ValidationPipe());
  await app.listen(8080);
}
bootstrap();
