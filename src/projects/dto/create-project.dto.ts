import { IsNotEmpty, IsString, Length } from 'class-validator';

export class CreateProjectDto {
  @Length(3, 63)
  physical_name: string;

  @Length(3, 63)
  logical_name: string;

  @IsNotEmpty()
  @Length(3, 63)
  file_name: string;

  @IsString()
  @IsNotEmpty()
  price_id: string;
}
