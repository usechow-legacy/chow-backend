export type ProjectType = {
  id?: number;
  physical_name?: string;
  logical_name?: string;
  key?: string;
};

export class Project {
  readonly id: number;
  readonly physical_name: string;
  readonly logical_name: string;
  readonly key: string;

  constructor({ id, physical_name, logical_name, key }: ProjectType) {
    this.id = id;
    this.physical_name = physical_name;
    this.logical_name = logical_name;
    this.key = key;
  }
}
