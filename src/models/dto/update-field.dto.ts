import { IsOptional, Length, ValidateIf } from 'class-validator';

export class UpdateFieldDto {
  @Length(3, 63)
  logical_name: string;

  @IsOptional()
  @Length(1, 255)
  description: string;

  @IsOptional()
  @ValidateIf((data) => {
    return data.placeholder !== '';
  })
  @Length(3, 255, { message: 'Placeholder must be at lest 3 characters and max 255 characters.' })
  placeholder?: string;
}
