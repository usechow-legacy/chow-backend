export type SectionType = {
  id?: number;
  logical_name?: string;
  physical_name?: string;
  section_for?: 'model' | 'page';
  created_at?: Date;
  updated_at?: Date;
};

export class Section {
  readonly id: number;
  readonly logical_name: string;
  readonly physical_name: string;
  readonly section_for: 'model' | 'page';
  readonly created_at: Date;
  readonly updated_at: Date;

  constructor({ id, physical_name, logical_name, section_for, created_at, updated_at }: SectionType) {
    this.id = id;
    this.physical_name = physical_name;
    this.logical_name = logical_name;
    this.section_for = section_for;
    this.created_at = created_at;
    this.updated_at = updated_at;
  }
}
