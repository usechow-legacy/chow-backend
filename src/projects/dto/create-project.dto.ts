import { Length } from 'class-validator';

export class CreateProjectDto {
  admin_id: number;

  @Length(3, 63)
  physical_name: string;

  @Length(3, 63)
  logical_name: string;
}
