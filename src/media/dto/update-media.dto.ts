import { PartialType } from '@nestjs/mapped-types';
import { CreateMediaDto } from './index';

export class UpdateMediaDto extends PartialType(CreateMediaDto) {}
