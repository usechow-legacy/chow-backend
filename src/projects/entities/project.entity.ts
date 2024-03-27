export type ProjectType = {
  id?: number;
  physical_name?: string;
  logical_name?: string;
  key?: string;
  logo_id?: number;
  active?: boolean;
};

export class Project {
  readonly id: number;
  readonly physical_name: string;
  readonly logical_name: string;
  readonly key: string;
  readonly logo_id: number;
  readonly active: boolean;

  constructor({ id, physical_name, logical_name, key, logo_id, active }: ProjectType) {
    this.id = id;
    this.physical_name = physical_name;
    this.logical_name = logical_name;
    this.key = key;
    this.logo_id = logo_id;
    this.active = active;
  }
}
