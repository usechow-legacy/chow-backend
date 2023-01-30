import { Project } from '../../projects/entities/project.entity';

export type AdminType = {
  id?: number;
  firstname?: string;
  lastname?: string;
  username?: string;
  email?: string;
  hash?: string;
  client_id?: string;
  projects?: Project[];
  created_at?: Date;
  updated_at?: Date;
};

export class Admin {
  readonly id: number;
  readonly firstname: string;
  readonly lastname: string;
  readonly username: string;
  readonly email: string;
  readonly hash: string;
  readonly client_id: string;
  readonly verified: boolean;
  readonly projects: Project[];
  readonly created_at: Date;
  readonly updated_at: Date;

  constructor({
    id,
    firstname,
    lastname,
    username,
    email,
    hash,
    client_id,
    projects,
  }: AdminType) {
    this.id = id;
    this.firstname = firstname;
    this.lastname = lastname;
    this.username = username;
    this.email = email;
    this.hash = hash;
    this.client_id = client_id;
    this.projects = projects;
  }
}
