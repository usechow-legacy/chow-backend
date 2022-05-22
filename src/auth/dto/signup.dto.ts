import { IsAlpha, IsEmail, IsString, Length, MinLength } from 'class-validator';

export class SignupDto {
  @IsAlpha()
  @Length(3, 63)
  firstname: string;

  @IsAlpha()
  @Length(3, 63)
  lastname: string;

  @IsString()
  @Length(3, 63)
  username: string;

  @IsEmail()
  email: string;

  @MinLength(6)
  password: string;
}
