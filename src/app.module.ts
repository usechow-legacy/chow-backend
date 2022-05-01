import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MediaModule } from './media/media.module';
import { ModelModule } from './model/model.module';
import { DatabaseModule } from './database/database.module';
import { ContentModule } from './content/content.module';

@Module({
  imports: [
    ConfigModule.forRoot(),
    DatabaseModule,
    MediaModule,
    ModelModule,
    ContentModule,
  ],
})
export class AppModule {}
