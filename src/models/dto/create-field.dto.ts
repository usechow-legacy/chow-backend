import { IsBoolean, IsNumber, IsOptional, Length } from 'class-validator';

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
  @IsNumber()
  relation_model_id?: number;

  @IsOptional()
  @Length(3, 3)
  relation_type?: string;

  @IsOptional()
  @IsNumber()
  relation_label_field_id?: number;

  @IsOptional()
  @Length(1)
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
  default_value?: any;
}
