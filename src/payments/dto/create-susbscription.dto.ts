import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class CreateSubscription {
  @IsString()
  @IsNotEmpty()
  price_id: string;

  @IsEmail()
  email: string;
}
