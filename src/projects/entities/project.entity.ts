export type ProjectType = {
  id?: number;
  physical_name?: string;
  logical_name?: string;
  database_name?: string;
};

export class Project {
  readonly id: number;
  readonly physical_name: string;
  readonly logical_name: string;
  readonly database_name: string;

  constructor({ id, physical_name, logical_name, database_name }: ProjectType) {
    this.id = id;
    this.physical_name = physical_name;
    this.logical_name = logical_name;
    this.database_name = database_name;
  }
}
