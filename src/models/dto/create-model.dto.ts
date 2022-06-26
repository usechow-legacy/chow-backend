import { Length, IsNotEmpty, IsNumber, IsBoolean } from 'class-validator';

export class CreateModelDto {
  @IsNumber()
  project_id: number;

  @Length(3, 63)
  logic_name: string;

  @Length(3, 63)
  physic_name: string;

  @IsNotEmpty()
  description: string;
  fields: Field[];
}

export class Field {
  @Length(3, 63)
  logic_name: string;

  @Length(3, 63)
  physic_name: string;

  @IsNotEmpty()
  description: string;

  @IsNotEmpty()
  type: string;

  @IsBoolean()
  required: boolean;
}
