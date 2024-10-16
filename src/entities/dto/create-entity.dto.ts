import { IsEnum, IsInt, IsOptional, IsString, Length, Matches, Min } from 'class-validator';

export class CreateEntityDto {
  @IsString({ message: 'Logical name must be a valid string.' })
  @Length(3, 63, {
    message: 'Logical name must be at least 3 characters and at most 63 characters.',
  })
  logical_name: string;

  @IsString({ message: 'Physical name must be a valid string.' })
  @Length(3, 63, {
    message: 'Physical name must be at least 3 characters and at most 63 characters.',
  })
  @Matches(/[a-z0-9_]/g, { message: 'Physical name can only contain alphanumeric and _ characters.' })
  physical_name: string;

  @IsString({ message: 'Description must be a valid string.' })
  @Length(1, 255, { message: 'Description be at least 1 character and at most 255 characters.' })
  @IsOptional()
  description: string;

  @IsString({ message: 'Entity type must be a valid string.' })
  @IsEnum(['models', 'pages'], { message: 'Entity type must be one of the following values: "models" or "pages"' })
  entity_type: number;

  @IsInt({ message: 'Section must be a valid integer number.' })
  @Min(1, { message: 'Section must be greater or equal to zero.' })
  @IsOptional()
  section?: number | null;
}
