import { IsEmail, IsNumberString, Length } from 'class-validator';

export class VerifyEmailDto {
  @IsNumberString()
  @Length(6, 6)
  code: string;

  @IsEmail()
  email: string;
}
