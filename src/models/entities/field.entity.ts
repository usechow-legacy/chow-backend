export type ModelFieldType = {
  id?: number;
  logicalName?: string;
  physicalName?: string;
  modelId?: number;
  createdAt?: string;
  updatedAt?: string;
};

export default class ModelField {
  readonly id: number;
  readonly logicalName: string;
  readonly physicalName: string;
  readonly modelId: number;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor({
    id,
    logicalName,
    physicalName,
    modelId,
    createdAt,
    updatedAt,
  }: ModelFieldType) {
    this.id = id;
    this.logicalName = logicalName;
    this.physicalName = physicalName;
    this.modelId = modelId;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }
}
