import { BadRequestException } from '@nestjs/common';
import { isEqual } from 'lodash';
import { FieldType } from 'src/models/entities';

export const fieldTypes: FieldType[] = [
  {
    id: 0,
    physicalName: 'TEXT',
    logicalName: 'Testo',
    jsVarType: 'string',
  },
  {
    id: 1,
    physicalName: 'JSONB',
    logicalName: 'Testo formattato',
    jsVarType: 'string',
  },
  {
    id: 2,
    physicalName: 'VARCHAR(255)',
    logicalName: 'Email',
    jsVarType: 'string',
  },
  {
    id: 3,
    physicalName: 'TEXT',
    logicalName: 'Testo Nascosto',
    jsVarType: 'string',
  },
  {
    id: 4,
    physicalName: 'INTEGER',
    logicalName: 'Numero Intero',
    jsVarType: 'number',
  },
  {
    id: 5,
    physicalName: 'DATE',
    logicalName: 'Data',
    jsVarType: 'string',
  },
  {
    id: 6,
    physicalName: 'INTEGER[]',
    logicalName: 'Media',
    jsVarType: 'object',
  },
  {
    id: 7,
    physicalName: 'INTEGER',
    logicalName: 'Relazione',
    jsVarType: 'number',
  },
  {
    id: 8,
    physicalName: 'DECIMAL(128, 64)',
    logicalName: 'Numero Decimale',
    jsVarType: 'number',
  },
  {
    id: 9,
    physicalName: 'BOOLEAN',
    logicalName: 'Booleano',
    jsVarType: 'boolean',
  },
];

export const getFieldTypeById = (id: number) => {
  const fieldType = fieldTypes.find((fieldType) => isEqual(fieldType.id, id));
  if (!fieldType) {
    throw new BadRequestException(`Field type with id ${id} not found`);
  }

  return fieldType;
};
