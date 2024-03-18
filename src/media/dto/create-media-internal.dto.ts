import { IsNotEmpty, IsNumber, IsString } from 'class-validator';
import { CreateMediaDto } from './create-media.dto';
import { PartialType } from '@nestjs/mapped-types';

export class CreateMediaInternalDto extends PartialType(CreateMediaDto) {
  @IsString()
  @IsNotEmpty()
  filename: string;

  @IsNumber()
  @IsNotEmpty()
  size: number;
}
