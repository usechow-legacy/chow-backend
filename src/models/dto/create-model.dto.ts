export class CreateModelDto {
  logic_name: string;
  physic_name: string;
  description: string;
  fields: Field[];
}

export class Field {
  logic_name: string;
  physic_name: string;
  description: string;
  type: string;
  required: boolean;
}
