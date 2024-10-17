import { Module } from '@nestjs/common';
import { FieldsService } from './fields.service';
import { FieldsController } from './fields.controller';
import { FieldsRepository } from './fields.repository';
import { EntitiesModule } from 'src/entities/entities.module';

@Module({
  controllers: [FieldsController],
  providers: [FieldsService, FieldsRepository],
  imports: [EntitiesModule],
})
export class FieldsModule {}
