export class CreateModelDto {
  logicName: string;
  physicName: string;
  fields: Field[];
}

export class Field {
  logicName: string;
  physicName: string;
  type: string;
  required: boolean;
}
