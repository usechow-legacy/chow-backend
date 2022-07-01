import { IsNumber, Length } from 'class-validator';

export class CreateFieldDto {
  @Length(3, 63)
  logical_name: string;

  @Length(3, 63)
  physical_name: string;

  @IsNumber()
  type_id: number;
}
