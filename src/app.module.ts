import { Module } from '@nestjs/common';
import { MediaModule } from './media/media.module';
import { ModelModule } from './model/model.module';
import { DatabaseModule } from './database/database.module';
import { ContentModule } from './content/content.module';

@Module({
  imports: [DatabaseModule, MediaModule, ModelModule, ContentModule],
})
export class AppModule {}
