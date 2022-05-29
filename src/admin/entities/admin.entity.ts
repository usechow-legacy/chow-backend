import { Project } from 'src/projects/entities/project.entity';

export class Admin {
  readonly id: number;
  readonly firstname: string;
  readonly lastname: string;
  readonly username: string;
  readonly email: string;
  readonly hash: string;
  readonly token: string;
  readonly verified: boolean;
  readonly projects: Project[];
  readonly created_at: Date;
  readonly updated_at: Date;

  constructor(id?: number, projects?: Project[]) {
    this.id = id;
    this.projects = projects;
  }
}
