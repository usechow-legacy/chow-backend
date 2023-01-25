export type FieldType = {
  id?: number;
  logicalName?: string;
  physicalName?: string;
  jsVarType?: string;
  createdAt?: string;
  updatedAt?: string;
};

export default class Field {
  readonly id: number;
  readonly logicalName: string;
  readonly physicalName: string;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor({
    id,
    logicalName,
    physicalName,
    createdAt,
    updatedAt,
  }: FieldType) {
    this.id = id;
    this.logicalName = logicalName;
    this.physicalName = physicalName;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }
}
