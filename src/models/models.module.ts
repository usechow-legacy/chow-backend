import { Module } from '@nestjs/common';
import { ModelsService } from './models.service';
import { ModelsController } from './models.controller';
import { ModelsRepository } from './models.repository';

@Module({
  controllers: [ModelsController],
  providers: [ModelsService, ModelsRepository],
  exports: [ModelsRepository],
})
export class ModelsModule {}
