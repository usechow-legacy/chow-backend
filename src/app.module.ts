import { Module } from '@nestjs/common';
import { MediaModule } from './media/media.module';
import { PrismaModule } from './prisma/prisma.module';
import { ModelModule } from './model/model.module';

@Module({
  imports: [MediaModule, PrismaModule, ModelModule],
})
export class AppModule {}
