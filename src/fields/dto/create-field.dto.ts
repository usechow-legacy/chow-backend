import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Length, IsOptional, IsString, IsBoolean, ValidateIf, Matches, Min, IsEnum } from 'class-validator';
import { FieldTypeEnum } from 'src/constants/fieldTypes';
import RelationEnum from 'src/lib/types/relation.enum';

export class CreateFieldDto {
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

  @IsInt({ message: 'Field type must be a valid integer number.' })
  @Min(0, { message: 'Field type must greater or equal to 0.' })
  type: number;

  @IsInt({ message: 'Target entity id must be a valid integer number.' })
  @Min(1, { message: 'Target entity id must greater or equal to 1.' })
  @ValidateIf((data) => data.type === FieldTypeEnum.RELATION)
  target?: number;

  @IsEnum(RelationEnum, { message: 'Relation type must be a valid relation type.' })
  @ValidateIf((data) => data.type === FieldTypeEnum.RELATION)
  relation_type?: string;

  @IsInt({ message: 'Display field id must be a valid integer number.' })
  @Min(1, { message: 'Display field id must greater or equal to 1.' })
  @ValidateIf((data) => data.type === FieldTypeEnum.RELATION)
  display_field?: number;

  @IsBoolean({ message: 'Required must be a valid boolean value' })
  @IsOptional()
  required: boolean;

  @IsBoolean({ message: 'Multiple values must be a valid boolean value' })
  @IsOptional()
  multiple_values?: boolean;

  @ApiProperty({ type: 'string', minLength: 3, maxLength: 255, required: false })
  @IsString({ message: 'Placeholder must be a valid string.' })
  @Length(1, 255, { message: 'Placeholder be at least 1 character and at most 255 characters.' })
  @IsOptional()
  placeholder?: string | null;

  @ApiProperty({ type: 'string', required: false })
  @IsString({ message: 'Source field must be a valid field name.' })
  @ValidateIf((data) => data.type === FieldTypeEnum.UUID)
  source_field?: string;

  @IsOptional()
  default_value?: unknown;
}
