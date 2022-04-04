import { Module } from '@nestjs/common';
import { MediaModule } from './media/media.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [MediaModule, PrismaModule],
})
export class AppModule {}
