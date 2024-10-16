import { PartialType, PickType } from '@nestjs/swagger';
import { CreateEntityDto } from './create-entity.dto';

export class UpdateEntityDto extends PartialType(
  PickType(CreateEntityDto, ['logical_name', 'description', 'section'] as const),
) {}
