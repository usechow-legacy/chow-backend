import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNumber, IsOptional, IsString, Length, ValidateIf } from 'class-validator';
import { FieldTypeEnum } from 'src/constants/fieldTypes';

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

  @ApiProperty({ type: 'string', minLength: 3, maxLength: 255, required: false })
  @IsString({ message: 'Placeholder must be a valid string.' })
  @ValidateIf((data) => {
    return data.placeholder !== '';
  })
  @IsOptional()
  @Length(3, 255, { message: 'Placeholder must be at lest 3 characters and max 255 characters.' })
  placeholder?: string;

  @ApiProperty({ type: 'string', required: false })
  @IsString({ message: 'Source field must be a valid field name.' })
  @ValidateIf((data) => data.type_id === FieldTypeEnum.UUID)
  source_field?: string;

  @IsOptional()
  default_value?: unknown;
}
