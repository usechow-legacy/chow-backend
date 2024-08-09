import { ModelField, ModelFieldType } from '.';
import { CreateModelDto } from '../dto';

export type ModelType = {
  id?: number;
  logicalName?: string;
  physicalName?: string;
  description?: string;
  sectionId?: number|null;
  fields?: ModelFieldType[];
  createdAt?: string;
  updatedAt?: string;
};

export type ModelJsonType = {
  id?: number;
  logical_name?: string;
  physical_name?: string;
  description?: string;
  section_id?: number|null;
  fields?: ModelFieldType[];
  created_at?: string;
  updated_at?: string;
};

export class Model {
  readonly id: number;
  readonly logicalName: string;
  readonly physicalName: string;
  readonly description: string;
  readonly sectionId: number|null;
  readonly fields: ModelFieldType[];
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor({ id, logicalName, physicalName, description, sectionId, fields, createdAt, updatedAt }: ModelType) {
    this.id = id;
    this.logicalName = logicalName;
    this.physicalName = physicalName;
    this.description = description;
    this.sectionId = sectionId;
    this.fields = fields;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  static fromJson(json: ModelJsonType): Model {
    return new Model({
      id: json.id,
      logicalName: json.logical_name,
      physicalName: json.physical_name,
      description: json.description,
      sectionId: json.section_id,
      createdAt: json.created_at,
      updatedAt: json.updated_at,
      fields: !!json.fields && json.fields.map(ModelField.fromJson),
    });
  }

  static fromCreateModelDto(dto: CreateModelDto) {
    return new Model({
      logicalName: dto.logical_name,
      physicalName: dto.physical_name,
      description: dto.description,
      sectionId: dto.section_id,
    });
  }

  static fromUpdateModelDto(dto: CreateModelDto) {
    return new Model({
      logicalName: dto.logical_name,
      description: dto.description,
    });
  }

  static toJson(model: ModelType) {
    return {
      id: model.id,
      logical_name: model.logicalName,
      physical_name: model.physicalName,
      description: model.description,
      section_id: model.sectionId,
      created_at: model.createdAt,
      updated_at: model.updatedAt,
      fields: model.fields ? model.fields.map((field) => ModelField.toJson(field)) : undefined,
    };
  }
}
