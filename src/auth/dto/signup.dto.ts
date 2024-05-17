import { IsAlpha, IsEmail, IsNumberString, IsString, Length, MinLength } from 'class-validator';

export class SignupDto {
  @IsNumberString()
  @Length(6, 6, { message: 'Code must be 6 digits long' })
  code: string;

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
