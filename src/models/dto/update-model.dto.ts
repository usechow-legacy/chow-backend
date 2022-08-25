import { PartialType } from '@nestjs/mapped-types';
import { CreateModelDto } from '.';

export class UpdateModelDto extends PartialType(CreateModelDto) {}
