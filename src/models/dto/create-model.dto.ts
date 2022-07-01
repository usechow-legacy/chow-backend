import { Length, IsNotEmpty, IsNumber, IsBoolean } from 'class-validator';

export class CreateModelDto {
  @Length(3, 63)
  logical_name: string;

  @Length(3, 63)
  physical_name: string;

  @IsNotEmpty()
  description: string;
  fields: Field[];
}

export class Field {
  @Length(3, 63)
  logical_name: string;

  @Length(3, 63)
  physical_name: string;

  @IsNotEmpty()
  description: string;

  @IsNumber()
  type: number;

  @IsBoolean()
  required: boolean;
}
