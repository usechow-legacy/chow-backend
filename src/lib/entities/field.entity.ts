import { FieldTypeEnum } from 'src/constants/fieldTypes';

export type Field = {
  id: number;
  logicalName: string;
  physicalName: string;
  description: string;
  type: FieldTypeEnum;
  modelId: number;
  required: boolean;
  multipleValues: boolean;
  placeholder: string;
  relation: {
    id: number;
    physicalName: string;
    displayField: string;
    relationType: string;
    destinationModel: string;
  };
  createdAt: string;
  updatedAt: string;
};

export type FieldRaw = {
  id: number;
  logical_name: string;
  physical_name: string;
  description: string;
  type: FieldTypeEnum;
  model_id: number;
  required: boolean;
  multiple_values: boolean;
  placeholder: string;
  relation: {
    id: number;
    physical_name: string;
    display_field: string;
    relation_type: string;
    destination_model: string;
  };
  created_at: string;
  updated_at: string;
};

export default class FieldEntity {
  readonly id: number;
  readonly logicalName: string;
  readonly physicalName: string;
  readonly description: string;
  readonly type: FieldTypeEnum;
  readonly modelId: number;
  readonly required: boolean;
  readonly multipleValues: boolean;
  readonly placeholder: string;
  readonly relation: {
    id: number;
    physicalName: string;
    displayField: string;
    relationType: string;
    destinationModel: string;
  };
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(entity: Field) {
    this.id = entity.id;
    this.logicalName = entity.logicalName;
    this.physicalName = entity.physicalName;
    this.description = entity.description;
    this.type = entity.type;
    this.modelId = entity.modelId;
    this.required = entity.required;
    this.multipleValues = entity.multipleValues;
    this.placeholder = entity.placeholder;
    this.relation = entity.relation;
    this.createdAt = entity.createdAt;
    this.updatedAt = entity.updatedAt;
  }

  static fromJson(json: FieldRaw): FieldEntity {
    return new FieldEntity({
      id: json.id,
      logicalName: json.logical_name,
      physicalName: json.physical_name,
      description: json.description,
      type: json.type,
      modelId: json.model_id,
      required: json.required,
      multipleValues: json.multiple_values,
      placeholder: json.placeholder,
      relation: json.relation
        ? {
            id: json.relation.id,
            physicalName: json.relation.physical_name,
            displayField: json.relation.display_field,
            relationType: json.relation.relation_type,
            destinationModel: json.relation.destination_model,
          }
        : undefined,
      createdAt: json.created_at,
      updatedAt: json.updated_at,
    });
  }

  static toJson(field: Field): FieldRaw {
    return {
      id: field.id,
      logical_name: field.logicalName,
      physical_name: field.physicalName,
      description: field.description,
      type: field.type,
      model_id: field.modelId,
      required: field.required,
      multiple_values: field.multipleValues,
      placeholder: field.placeholder,
      relation: {
        id: field.relation.id,
        physical_name: field.relation.physicalName,
        display_field: field.relation.displayField,
        relation_type: field.relation.relationType,
        destination_model: field.relation.destinationModel,
      },
      created_at: field.createdAt,
      updated_at: field.updatedAt,
    };
  }
}
