import { IsOptional, Length, ValidateIf } from 'class-validator';

export class UpdateProjectDto {
  @Length(3, 63)
  logical_name: string;
}
