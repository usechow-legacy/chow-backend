import { APP_GUARD } from '@nestjs/core';
import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ModelsModule } from './models/models.module';
import { DatabaseModule } from './database/database.module';
import { ContentModule } from './content/content.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { AdminsModule } from './admins/admins.module';
import { ProjectsModule } from './projects/projects.module';
import { AbilityModule } from './ability/ability.module';
import configuration from '../config/configuration';
import { LoggerModule } from 'nestjs-pino';
import { MailModule } from './mail/mail.module';
import { MediaModule } from './media/media.module';
import { SectionsModule } from './sections/sections.module';
import { SettingsModule } from './settings/settings.module';
import { PagesModule } from './pages/pages.module';
import { PaginationMiddleware } from './middlewares/pagination.middleware';
import { transport } from './utils/logger';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        name: 'Chow Backend',
        level: process.env.NODE_ENV !== 'production' ? 'debug' : 'info',
        transport:
          process.env.NODE_ENV === 'production'
            ? {
                target: 'pino-loki',
                options: {
                  batching: true,
                  interval: 5,

                  host: 'https://loki.loki-stack.svc.cluster.local:3100',
                },
              }
            : {
                target: 'pino-pretty',
                options: {
                  colorize: true,
                  colorizeObjects: true,
                  translateTime: true,
                  ignore: 'pid,hostname',
                },
              },
      },
    }),
    ConfigModule.forRoot({
      load: [configuration],
      isGlobal: true,
    }),
    ThrottlerModule.forRoot({
      ttl: 60,
      limit: 500,
    }),
    ModelsModule,
    ContentModule,
    DatabaseModule,
    UsersModule,
    AuthModule,
    AdminsModule,
    ProjectsModule,
    AbilityModule,
    MailModule,
    MediaModule,
    SectionsModule,
    SettingsModule,
    PagesModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(PaginationMiddleware).forRoutes({
      path: '/content',
      method: RequestMethod.GET,
      version: ['1'],
    });
  }
}
