import { IsNumberString, IsString, Length } from 'class-validator';

export class CreateMediaDto {
  @IsString()
  @Length(3, 100)
  name: string;

  @IsNumberString()
  projectId: number;
}
