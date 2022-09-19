export type ProjectType = {
  id?: number;
  physical_name?: string;
  logical_name?: string;
  key?: string;
  logo_id?: number;
};

export class Project {
  readonly id: number;
  readonly physical_name: string;
  readonly logical_name: string;
  readonly key: string;
  readonly logo_id: number;

  constructor({ id, physical_name, logical_name, key, logo_id }: ProjectType) {
    this.id = id;
    this.physical_name = physical_name;
    this.logical_name = logical_name;
    this.key = key;
    this.logo_id = logo_id;
  }
}
