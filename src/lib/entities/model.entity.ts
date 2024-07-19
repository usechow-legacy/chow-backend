import FieldEntity, { Field, FieldRaw } from './field.entity';

export type Model = {
  id: number;
  logicalName: string;
  physicalName: string;
  description: string;
  sectionId: number;
  fields: Array<Field>;
  createdAt: string;
  updatedAt: string;
};

export type ModelRaw = {
  id: number;
  logical_name: string;
  physical_name: string;
  description: string;
  section_id: number;
  fields: Array<FieldRaw>;
  created_at: string;
  updated_at: string;
};

export default class ModelEntity {
  readonly id: number;
  readonly logicalName: string;
  readonly physicalName: string;
  readonly description: string;
  readonly sectionId: number;
  readonly fields: Array<FieldEntity>;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(entity: Model) {
    this.id = entity.id;
    this.logicalName = entity.logicalName;
    this.physicalName = entity.physicalName;
    this.description = entity.description;
    this.sectionId = entity.sectionId;
    this.fields = entity.fields;
    this.createdAt = entity.createdAt;
    this.updatedAt = entity.updatedAt;
  }

  static fromJson(json: ModelRaw): ModelEntity {
    return new ModelEntity({
      id: json.id,
      logicalName: json.logical_name,
      physicalName: json.physical_name,
      description: json.description,
      sectionId: json.section_id,
      fields: json.fields.map(FieldEntity.fromJson),
      createdAt: json.created_at,
      updatedAt: json.created_at,
    });
  }

  static toJson(model: Model): ModelRaw {
    return {
      id: model.id,
      logical_name: model.logicalName,
      physical_name: model.physicalName,
      description: model.description,
      section_id: model.sectionId,
      fields: model.fields.map(FieldEntity.toJson),
      created_at: model.createdAt,
      updated_at: model.updatedAt,
    };
  }
}
