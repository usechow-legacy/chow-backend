export type ModelFieldType = {
  id?: number;
  logicalName?: string;
  physicalName?: string;
  typeId?: number;
  modelId?: number;
  required?: boolean;
  multiple?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type ModelFieldJsonType = {
  id?: number;
  logical_name?: string;
  physical_name?: string;
  type?: number;
  model_id?: number;
  required?: boolean;
  multiple_values?: boolean;
  created_at?: string;
  updated_at?: string;
};

export class ModelField {
  readonly id: number;
  readonly logicalName: string;
  readonly physicalName: string;
  readonly typeId: number;
  readonly modelId: number;
  readonly required: boolean;
  readonly multiple?: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor({
    id,
    logicalName,
    physicalName,
    typeId,
    modelId,
    required,
    multiple,
    createdAt,
    updatedAt,
  }: ModelFieldType) {
    this.id = id;
    this.logicalName = logicalName;
    this.physicalName = physicalName;
    this.typeId = typeId;
    this.modelId = modelId;
    this.required = required;
    this.multiple = multiple;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  static fromJson(json: ModelFieldJsonType): ModelField {
    return new ModelField({
      id: json.id,
      logicalName: json.logical_name,
      physicalName: json.physical_name,
      typeId: json.type,
      modelId: json.model_id,
      required: json.required,
      multiple: json.multiple_values,
      createdAt: json.created_at,
      updatedAt: json.updated_at,
    });
  }

  static toJson(field: ModelFieldType) {
    return {
      id: field.id,
      logical_name: field.logicalName,
      physical_name: field.physicalName,
      type_id: field.typeId,
      model_id: field.modelId,
      required: field.required,
      multiple_values: field.multiple,
      created_at: field.createdAt,
      updated_at: field.updatedAt,
    };
  }
}
