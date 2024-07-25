import { Length, IsNumber, IsOptional } from 'class-validator';

export class CreateModelDto {
  @Length(3, 63)
  logical_name: string;

  @Length(3, 63)
  physical_name: string;

  description: string;

  @IsNumber()
  @IsOptional()
  section_id: number;
}
