import { IsNotEmpty, IsString, Length } from 'class-validator';

export class CreateMediaDto {
  @IsString()
  @Length(3, 100)
  name: string;

  @IsString()
  @IsNotEmpty()
  filename: string;

  @IsString()
  @IsNotEmpty()
  description: string;
}
