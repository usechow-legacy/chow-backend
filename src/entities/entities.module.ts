import { Module } from '@nestjs/common';
import { EntitiesService } from './entities.service';
import { EntitiesController } from './entities.controller';
import { EntitiesRepository } from './entities.repository';

@Module({
  controllers: [EntitiesController],
  providers: [EntitiesService, EntitiesRepository],
  exports: [EntitiesService, EntitiesRepository],
})
export class EntitiesModule {}
