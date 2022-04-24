import { Module } from '@nestjs/common';
import { MediaModule } from './media/media.module';
import { ModelModule } from './model/model.module';
import { DatabaseModule } from './database/database.module';

@Module({
  imports: [DatabaseModule, MediaModule, ModelModule],
})
export class AppModule {}
