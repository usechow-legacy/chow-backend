import { IsBoolean, IsNumber, IsOptional, IsString, Length } from 'class-validator';

export class CreateFieldDto {
  @Length(3, 63)
  logical_name: string;

  @Length(3, 63)
  physical_name: string;

  @Length(1, 255)
  description: string;

  @IsNumber()
  type_id: number;

  @IsOptional()
  @IsString()
  destination_model?: string;

  @IsOptional()
  @IsString()
  relation_type?: string;

  @IsOptional()
  @IsString()
  display_field?: string;

  @IsNumber()
  model_id: number;

  @IsBoolean()
  required: boolean;

  @IsOptional()
  @IsBoolean()
  multiple_values?: boolean;

  @IsOptional()
  @Length(1, 40)
  placeholder?: string;

  @IsOptional()
  default_value?: unknown;
}
