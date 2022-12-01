import { IsBoolean, IsNumber, IsOptional, Length } from 'class-validator';

export class CreateFieldDto {
  @Length(3, 63)
  logical_name: string;

  @Length(3, 63)
  physical_name: string;

  @IsNumber()
  type_id: number;

  @IsNumber()
  model_id: number;

  @IsBoolean()
  required: boolean;

  @IsOptional()
  default_value?: any;
}
