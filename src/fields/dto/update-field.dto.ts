import { PartialType, PickType } from '@nestjs/swagger';
import { CreateFieldDto } from './create-field.dto';

export class UpdateFieldDto extends PartialType(
  PickType(CreateFieldDto, ['logical_name', 'description', 'physical_name'] as const),
) {}
