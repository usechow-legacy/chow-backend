import { PartialType } from '@nestjs/mapped-types';
import { CreateMediaInternalDto } from './index';

export class UpdateMediaDto extends PartialType(CreateMediaInternalDto) {}
