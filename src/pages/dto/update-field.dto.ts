import { IsOptional, Length } from 'class-validator';

export class UpdateFieldDto {
  @IsOptional()
  @Length(3, 63)
  logical_name?: string;

  @IsOptional()
  @Length(1, 255)
  description?: string;

  @IsOptional()
  @Length(1, 40)
  placeholder?: string;

  @IsOptional()
  content?: any;
}
