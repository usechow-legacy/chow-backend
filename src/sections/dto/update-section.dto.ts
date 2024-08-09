import { Length } from 'class-validator';

export class UpdateSectionDto {
  @Length(3, 63)
  logical_name: string;
}
