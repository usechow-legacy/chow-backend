import { BadRequestException } from '@nestjs/common';
import { isEqual } from 'lodash';
import { FieldType } from 'src/models/entities';

export enum FieldTypeEnum {
  TEXT = 0,
  FORMATTED_TEXT = 1,
  EMAIL = 2,
  HIDDEN_TEXT = 3,
  NUMBER = 4,
  DATE = 5,
  MEDIA = 6,
  RELATION = 7,
  DECIMAL_NUMBER = 8,
  BOOLEAN = 9,
  UUID = 10,
}

export const fieldTypes: FieldType[] = [
  {
    id: FieldTypeEnum.TEXT,
    physicalName: 'TEXT',
    logicalName: 'Testo',
    jsVarType: 'string',
  },
  {
    id: FieldTypeEnum.FORMATTED_TEXT,
    physicalName: 'JSONB',
    logicalName: 'Testo formattato',
    jsVarType: 'string',
  },
  {
    id: FieldTypeEnum.EMAIL,
    physicalName: 'VARCHAR(255)',
    logicalName: 'Email',
    jsVarType: 'string',
  },
  {
    id: FieldTypeEnum.HIDDEN_TEXT,
    physicalName: 'TEXT',
    logicalName: 'Testo Nascosto',
    jsVarType: 'string',
  },
  {
    id: FieldTypeEnum.NUMBER,
    physicalName: 'INTEGER',
    logicalName: 'Numero Intero',
    jsVarType: 'number',
  },
  {
    id: FieldTypeEnum.DATE,
    physicalName: 'DATE',
    logicalName: 'Data',
    jsVarType: 'string',
  },
  {
    id: FieldTypeEnum.MEDIA,
    physicalName: 'INTEGER[]',
    logicalName: 'Media',
    jsVarType: 'object',
  },
  {
    id: FieldTypeEnum.RELATION,
    physicalName: 'INTEGER',
    logicalName: 'Relazione',
    jsVarType: 'object',
  },
  {
    id: FieldTypeEnum.DECIMAL_NUMBER,
    physicalName: 'DECIMAL(128, 64)',
    logicalName: 'Numero Decimale',
    jsVarType: 'number',
  },
  {
    id: FieldTypeEnum.BOOLEAN,
    physicalName: 'BOOLEAN',
    logicalName: 'Booleano',
    jsVarType: 'boolean',
  },
  {
    id: FieldTypeEnum.UUID,
    physicalName: 'TEXT',
    logicalName: 'UUID',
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
