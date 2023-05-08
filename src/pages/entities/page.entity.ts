import { PageField, PageFieldType } from '.';

export type PageType = {
  id?: number;
  logicalName?: string;
  physicalName?: string;
  description?: string;
  sectionId: number;
  fields?: PageFieldType[];
  createdAt?: string;
  updatedAt?: string;
};

export type PageJsonType = {
  id?: number;
  logical_name?: string;
  physical_name?: string;
  description?: string;
  section_id?: number;
  fields?: PageFieldType[];
  created_at?: string;
  updated_at?: string;
};

export class Page {
  readonly id: number;
  readonly logicalName: string;
  readonly physicalName: string;
  readonly description: string;
  readonly sectionId: number;
  readonly fields: PageFieldType[];
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor({
    id,
    logicalName,
    physicalName,
    description,
    sectionId,
    fields,
    createdAt,
    updatedAt,
  }: PageType) {
    this.id = id;
    this.logicalName = logicalName;
    this.physicalName = physicalName;
    this.description = description;
    this.sectionId = sectionId;
    this.fields = fields;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  static fromJson(json: PageJsonType): Page {
    return new Page({
      id: json.id,
      logicalName: json.logical_name,
      physicalName: json.physical_name,
      description: json.description,
      sectionId: json.section_id,
      createdAt: json.created_at,
      updatedAt: json.updated_at,
      fields: !!json.fields && json.fields.map(PageField.fromJson),
    });
  }

  static toJson(page: PageType) {
    return {
      id: page.id,
      logical_name: page.logicalName,
      physical_name: page.physicalName,
      description: page.description,
      section_id: page.sectionId,
      created_at: page.createdAt,
      updated_at: page.updatedAt,
      fields: !!page.fields
        ? page.fields.map((field) => PageField.toJson(field))
        : undefined,
    };
  }
}
