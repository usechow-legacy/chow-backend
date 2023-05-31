import { PartialType } from '@nestjs/mapped-types';
import { CreatePageDto } from '.';

export class UpdatePageDto extends PartialType(CreatePageDto) {}
