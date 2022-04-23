import { Module } from '@nestjs/common';
import { MediaModule } from './media/media.module';
import { ModelModule } from './model/model.module';

@Module({
  imports: [MediaModule, ModelModule],
})
export class AppModule {}
