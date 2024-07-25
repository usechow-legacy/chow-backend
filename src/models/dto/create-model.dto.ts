import { Length, IsNumber } from 'class-validator';

export class CreateModelDto {
  @Length(3, 63)
  logical_name: string;

  @Length(3, 63)
  physical_name: string;

  description: string;

  @IsNumber()
  section_id: number;
}
