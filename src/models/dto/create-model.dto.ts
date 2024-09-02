import { Length, IsNumber, ValidateIf } from 'class-validator';

export class CreateModelDto {
  @Length(3, 63)
  logical_name: string;

  @Length(3, 63)
  physical_name: string;

  description: string;

  @IsNumber()
  @ValidateIf((object, value) => value !== null) // Allow null (to validate correctly, the condition should return false)
  section_id?: number | null;
}
