import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MediaModule } from './media/media.module';
import { ModelModule } from './model/model.module';
import { DatabaseModule } from './database/database.module';
import { ContentModule } from './content/content.module';
import configuration from '../config/configuration';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: 'env/.env',
      load: [configuration],
      isGlobal: true,
    }),
    DatabaseModule,
    MediaModule,
    ModelModule,
    ContentModule,
  ],
})
export class AppModule {}
