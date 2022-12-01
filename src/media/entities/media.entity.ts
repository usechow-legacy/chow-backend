import { FileType } from 'src/utils/file-type.enum';
import { Project } from '../../projects/entities/project.entity';

export type MediaType = {
  id?: number;
  name?: string;
  path?: string;
  project?: Project;
  type?: FileType;
  created_at?: Date;
  updated_at?: Date;
};

export class Media {
  readonly id: number;
  readonly name: string;
  readonly path: string;
  readonly project: Project;
  readonly type: FileType;
  readonly created_at: Date;
  readonly updated_at: Date;

  constructor({ id, name, path, project, type }: MediaType) {
    this.id = id;
    this.name = name;
    this.path = path;
    this.project = project;
    this.type = type;
  }
}
