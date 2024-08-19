import { Optional } from '@nestjs/common';
import { IsNotEmpty, IsString, Length } from 'class-validator';

export class CreateProjectDto {
  @Length(3, 63)
  physical_name: string;

  @Length(3, 63)
  logical_name: string;

  @Optional()
  file_name: string;

  @IsString()
  @IsNotEmpty()
  product: string;
}
