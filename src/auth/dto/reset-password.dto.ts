import { IsNotEmpty, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @MinLength(6)
  password: string;

  @MinLength(6)
  passwordConfirmation: string;

  @IsNotEmpty()
  code: string;
}
