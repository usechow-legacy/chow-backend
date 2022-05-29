import { IsEmail, IsOptional, Length } from 'class-validator';

// TODO: invece che fare la validazione con validateIf aggiungere un controllo direttamente nel controllor

export class UpdateAdminDto {
  @Length(3, 63)
  @IsOptional()
  firstname: string;

  @Length(3, 63)
  @IsOptional()
  lastname: string;

  @Length(3, 63)
  @IsOptional()
  username: string;

  @IsEmail()
  @IsOptional()
  email: string;
}
