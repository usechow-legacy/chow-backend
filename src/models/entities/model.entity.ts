import ModelField, { ModelFieldType } from './modelField.entity';

export type ModelType = {
  id?: number;
  logicalName?: string;
  physicalName?: string;
  description?: string;
  fields?: ModelFieldType[];
  createdAt?: string;
  updatedAt?: string;
};

export default class Model {
  readonly id: number;
  readonly logicalName: string;
  readonly physicalName: string;
  readonly description: string;
  readonly fields: ModelFieldType[];
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor({
    id,
    logicalName,
    physicalName,
    description,
    fields,
    createdAt,
    updatedAt,
  }: ModelType) {
    this.id = id;
    this.logicalName = logicalName;
    this.physicalName = physicalName;
    this.description = description;
    this.fields = fields;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  static fromJson(json: ModelType): Model {
    return new Model({
      ...json,
      fields: json.fields.map(ModelField.fromJson),
    });
  }
}
