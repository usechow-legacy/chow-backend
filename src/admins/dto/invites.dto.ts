import { IsBoolean, IsEmail, IsOptional, Length } from 'class-validator';

export class InvitesDto {
  @IsEmail()
  email: string;

  @IsBoolean()
  @IsOptional()
  resend: boolean;
}
