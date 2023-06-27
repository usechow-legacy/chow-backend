import { IsEmail } from 'class-validator';

export class InviteDto {
  @IsEmail()
  receiver_email: string;
}
