import { IsString, Length } from 'class-validator';

export class MediaDto {
  @IsString()
  @Length(3, 100)
  name: string;
}
