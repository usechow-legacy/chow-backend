export type ModelFieldType = {
  id?: number;
  logicalName?: string;
  physicalName?: string;
  typeId?: number;
  modelId?: number;
  createdAt?: string;
  updatedAt?: string;
};

export default class ModelField {
  readonly id: number;
  readonly logicalName: string;
  readonly physicalName: string;
  readonly typeId: number;
  readonly modelId: number;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor({
    id,
    logicalName,
    physicalName,
    typeId,
    modelId,
    createdAt,
    updatedAt,
  }: ModelFieldType) {
    this.id = id;
    this.logicalName = logicalName;
    this.physicalName = physicalName;
    this.typeId = typeId;
    this.modelId = modelId;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  static fromJson(json: ModelFieldType): ModelField {
    return new ModelField(json);
  }

  static toJson(field: ModelFieldType) {
    return {
      id: field.id,
      logical_name: field.logicalName,
      physical_name: field.physicalName,
      type_id: field.typeId,
      model_id: field.modelId,
      created_at: field.createdAt,
      updated_at: field.updatedAt,
    };
  }
}
