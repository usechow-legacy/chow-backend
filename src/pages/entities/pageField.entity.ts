export type PageFieldType = {
  id?: number;
  logicalName?: string;
  physicalName?: string;
  typeId?: number;
  pageId?: number;
  required?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type PageFieldJsonType = {
  id?: number;
  logical_name?: string;
  physical_name?: string;
  type_id?: number;
  page_id?: number;
  required?: boolean;
  created_at?: string;
  updated_at?: string;
};

export class PageField {
  readonly id: number;
  readonly logicalName: string;
  readonly physicalName: string;
  readonly typeId: number;
  readonly pageId: number;
  readonly required: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor({
    id,
    logicalName,
    physicalName,
    typeId,
    pageId,
    required,
    createdAt,
    updatedAt,
  }: PageFieldType) {
    this.id = id;
    this.logicalName = logicalName;
    this.physicalName = physicalName;
    this.typeId = typeId;
    this.pageId = pageId;
    this.required = required;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  static fromJson(json: PageFieldJsonType): PageField {
    return new PageField({
      id: json.id,
      logicalName: json.logical_name,
      physicalName: json.physical_name,
      typeId: json.type_id,
      pageId: json.page_id,
      required: json.required,
      createdAt: json.created_at,
      updatedAt: json.updated_at,
    });
  }

  static toJson(field: PageFieldType) {
    return {
      id: field.id,
      logical_name: field.logicalName,
      physical_name: field.physicalName,
      type_id: field.typeId,
      page_id: field.pageId,
      required: field.required,
      created_at: field.createdAt,
      updated_at: field.updatedAt,
    };
  }
}
