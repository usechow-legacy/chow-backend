import { Length, IsNotEmpty, IsOptional } from 'class-validator';
import { CreateFieldDto } from '.';

export class CreateModelDto {
  @Length(3, 63)
  logical_name: string;

  @Length(3, 63)
  physical_name: string;

  @IsNotEmpty()
  description: string;

  @IsOptional()
  fields?: CreateFieldDto[];
}
