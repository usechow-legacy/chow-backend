import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CacheModule } from '@nestjs/cache-manager';
import type { RedisClientOptions } from 'redis';
import { redisStore } from 'cache-manager-redis-yet';
import pino from 'pino';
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
import { PaymentsModule } from './payments/payments.module';
import { MetricsModule } from './metrics/metrics.module';
import { NotificationsModule } from './notifications/notifications.module';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp:
        process.env.NODE_ENV === 'development'
          ? {
              transport: {
                target: 'pino-pretty',
              },
            }
          : {
              name: 'Chow Backend',
              level: process.env.NODE_ENV !== 'production' ? 'debug' : 'info',
              stream: pino.destination({
                minLength: 4096,
                sync: false,
              }),
            },
    }),
    ConfigModule.forRoot({
      load: [configuration],
      isGlobal: true,
    }),
    CacheModule.registerAsync<RedisClientOptions>({
      isGlobal: true,
      useFactory: async (configService: ConfigService) => {
        const store = await redisStore({
          ttl: configService.get('redis.ttl'),
          socket: {
            host: configService.get('redis.host'),
            port: configService.get('redis.port'),
          },
          username: configService.get('redis.username'),
          password: configService.get('redis.password'),
        });

        return { store };
      },
      inject: [ConfigService],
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
    PaymentsModule,
    MetricsModule,
    NotificationsModule,
  ],
})
export class AppModule {}
