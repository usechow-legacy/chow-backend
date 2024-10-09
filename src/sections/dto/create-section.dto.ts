import { IsIn, IsNotEmpty, IsString, Length } from 'class-validator';

export class CreateSectionDto {
  @Length(3, 63)
  logical_name: string;

  @Length(3, 63)
  physical_name: string;

  @IsNotEmpty()
  @IsString()
  @IsIn(['model', 'page'], {
    message: 'section_for must be "model" or "page"',
  })
  section_for: string;
}
