import { Length, IsNotEmpty, IsOptional, IsNumber } from 'class-validator';
import { CreateFieldDto } from '.';

export class CreateModelDto {
  @Length(3, 63)
  logical_name: string;

  @Length(3, 63)
  physical_name: string;

  @IsNotEmpty()
  description: string;

  @IsNumber()
  section_id: number;

  @IsOptional()
  fields?: CreateFieldDto[];
}
