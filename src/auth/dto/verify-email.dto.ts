import { IsEmail, IsNumberString, IsUUID, Length } from 'class-validator';

export class VerifyEmailDto {
  @IsUUID()
  code: string;

  @IsEmail()
  email: string;
}
