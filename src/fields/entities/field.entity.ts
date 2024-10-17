import { FieldTypeEnum } from 'src/constants/fieldTypes';

export type Field = {
  id: number;
  logicalName: string;
  physicalName: string;
  description: string | null;
  type: FieldTypeEnum;
  entity: number;
  placeholder: string | null;
  sourceField: number | null;
  required: boolean;
  multipleValues: boolean;
  createdAt: string;
  updatedAt: string;
};

export type FieldRaw = {
  id: number;
  logical_name: string;
  physical_name: string;
  description: string | null;
  type: FieldTypeEnum;
  entity: number;
  placeholder: string | null;
  source_field: number | null;
  required: boolean;
  multiple_values: boolean;
  created_at: string;
  updated_at: string;
};

export class FieldEntity {
  static fromRaw(field: FieldRaw): Field {
    return {
      id: field.id,
      logicalName: field.logical_name,
      physicalName: field.physical_name,
      description: field.description,
      type: field.type,
      entity: field.entity,
      placeholder: field.placeholder,
      sourceField: field.source_field,
      required: field.required,
      multipleValues: field.multiple_values,
      createdAt: field.created_at,
      updatedAt: field.updated_at,
    };
  }

  static toRaw(field: Field): FieldRaw {
    return {
      id: field.id,
      logical_name: field.logicalName,
      physical_name: field.physicalName,
      description: field.description,
      type: field.type,
      entity: field.entity,
      placeholder: field.placeholder,
      source_field: field.sourceField,
      required: field.required,
      multiple_values: field.multipleValues,
      created_at: field.createdAt,
      updated_at: field.updatedAt,
    };
  }
}
