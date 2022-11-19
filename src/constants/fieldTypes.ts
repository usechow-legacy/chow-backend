import { BadRequestException } from '@nestjs/common';
import { isEqual } from 'lodash';
import { FieldType } from 'src/models/entities';

export const fieldTypes: FieldType[] = [
  {
    id: 0,
    physicalName: 'varchar(255)',
    logicalName: 'Testo',
  },
  {
    id: 1,
    physicalName: 'integer',
    logicalName: 'Numero',
  },
];

export const getFieldTypeById = (id: number) => {
  const fieldType = fieldTypes.find((fieldType) => isEqual(fieldType.id, id));
  if (!fieldType) {
    throw new BadRequestException(`Field type with id ${id} not found`);
  }

  return fieldType;
};
