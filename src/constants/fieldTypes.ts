import { BadRequestException } from '@nestjs/common';
import { isEqual } from 'lodash';
import { FieldType } from 'src/models/entities';

export const fieldTypes: FieldType[] = [
  {
    id: 0,
    physicalName: 'varchar(255)',
    logicalName: 'Testo',
    jsVarType: 'string',
  },
  {
    id: 1,
    physicalName: 'text',
    logicalName: 'Testo formattato',
    jsVarType: 'string',
  },
  {
    id: 2,
    physicalName: 'varchar(255)',
    logicalName: 'Email',
    jsVarType: 'string',
  },
  {
    id: 3,
    physicalName: 'varchar(255)',
    logicalName: 'Password',
    jsVarType: 'string',
  },
  {
    id: 4,
    physicalName: 'integer',
    logicalName: 'Numero',
    jsVarType: 'number',
  },
  {
    id: 5,
    physicalName: 'integer[]',
    logicalName: 'Media',
    jsVarType: 'object',
  },
  {
    id: 6,
    physicalName: 'integer',
    logicalName: 'Relazione',
    jsVarType: 'number',
  },
  {
    id: 7,
    physicalName: 'varchar(255)',
    logicalName: 'Data',
    jsVarType: 'string',
  },
];

export const getFieldTypeById = (id: number) => {
  const fieldType = fieldTypes.find((fieldType) => isEqual(fieldType.id, id));
  if (!fieldType) {
    throw new BadRequestException(`Field type with id ${id} not found`);
  }

  return fieldType;
};
