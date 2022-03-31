import { IsNotEmpty } from 'class-validator';

export class CreateMediaDto {
  @IsNotEmpty()
  name: string;
}
