import { Length, IsNotEmpty, IsNumber } from 'class-validator';

export class CreatePageDto {
  @Length(3, 63)
  logical_name: string;

  @Length(3, 63)
  physical_name: string;

  @IsNotEmpty()
  description: string;

  @IsNumber()
  section_id: number;
}
