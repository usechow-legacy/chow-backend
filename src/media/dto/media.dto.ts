import { IsAlphanumeric, IsNotEmpty, Length } from 'class-validator';

export class MediaDto {
  @IsAlphanumeric()
  @Length(3, 100)
  name: string;
}
