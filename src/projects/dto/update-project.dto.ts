import { IsNotEmpty, IsOptional, Length, ValidateIf } from 'class-validator';

export class UpdateProjectDto {
  @Length(3, 63)
  @ValidateIf((object) => !object.logical_name || object.physical_name)
  physical_name: string;

  @Length(3, 63)
  @ValidateIf((object) => !object.physical_name || object.logical_name)
  logical_name: string;

  @IsOptional()
  file_name: string;
}
