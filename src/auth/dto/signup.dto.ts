import { IsAlpha, IsEmail, Length, MinLength } from 'class-validator';

export class SignupDto {
  @IsAlpha()
  @Length(3, 63)
  firstname: string;

  @IsAlpha()
  @Length(3, 63)
  lastname: string;

  @IsEmail()
  email: string;

  @MinLength(6)
  password: string;
}
