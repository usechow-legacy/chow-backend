import { IsNotEmpty, IsString, Length } from 'class-validator';

export class CreateSectionDto {
  @Length(3, 63)
  logical_name: string;

  @Length(3, 63)
  physical_name: string;

  @IsNotEmpty()
  @IsString()
  section_for: string;
}
