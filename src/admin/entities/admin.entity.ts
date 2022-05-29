import { Project } from 'src/projects/entities/project.entity';

export class Admin {
  id: number;
  firstname: string;
  lastname: string;
  username: string;
  email: string;
  hash: string;
  token: string;
  verified: boolean;
  projects: Project[];
  created_at: Date;
  updated_at: Date;
}
