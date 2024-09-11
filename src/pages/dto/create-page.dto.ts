import { IsNotEmpty, IsNumber, Matches, IsString, MinLength, MaxLength, IsOptional, Min } from 'class-validator';

export type CreatePageInput = {
  logicalName: string;
  physicalName: string;
  description: string | null;
  section: number | null;
};

export class CreatePageDto {
  @IsString({ message: 'Page name must be a string' })
  @IsNotEmpty({ message: 'Page name is required' })
  @MinLength(3, { message: 'Page name must be at least 3 characters long' })
  @MaxLength(63, { message: 'Page name must be at most 63 characters long' })
  logical_name: string;

  @IsString({ message: 'Page physical name must be a string' })
  @IsNotEmpty({ message: 'Page physical name is required' })
  @MinLength(3, { message: 'Page physical name must be at least 3 characters long' })
  @MaxLength(63, { message: 'Page physical name must be at most 63 characters long' })
  @Matches(/^[a-zA-Z0-9_-]*$/gm, {
    message: 'Page physical name can only contain alphanumeric characters, underscores, and hyphens',
  })
  physical_name: string;

  @IsOptional()
  @IsString({ message: 'Page description must be a string' })
  @IsNotEmpty({ message: 'Page description is cannot be empty' })
  @MinLength(3, { message: 'Page description must be at least 3 characters long' })
  @MaxLength(255, { message: 'Page description must be at most 255 characters long' })
  description: string;

  @IsOptional()
  @IsNumber({}, { message: 'Page section ID must be a number' })
  @Min(1, { message: 'Page section ID must be greater than or equal to 1' })
  section_id: number;

  static toJson(input: CreatePageDto) {
    return {
      logicalName: input.logical_name,
      physicalName: input.physical_name,
      description: input.description,
      section: input.section_id,
    };
  }
}
