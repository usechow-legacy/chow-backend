import { GenericRepository } from 'src/repositories/generic.repository';
import { Project } from './entities';
import { Knex } from 'knex';
import constants from 'src/constants';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProjectsRepository extends GenericRepository<Project> {
  getAll(connection: Knex): Promise<Project[]> {
    return connection(constants.database.tables.main.projects);
  }
  get(connection: Knex, id: string): Promise<Project> {
    return connection(constants.database.tables.main.projects).where({ id })[0];
  }
  create(connection: Knex, item: Project): Promise<Project> {
    return connection(constants.database.tables.main.projects).insert(item);
  }
  update(connection: Knex, id: string, item: Project): Promise<Project> {
    return connection(constants.database.tables.main.projects)
      .where({ id })
      .update(item);
  }
  delete(connection: Knex, id: string): Promise<Project> {
    return connection(constants.database.tables.main.projects)
      .where({ id })
      .del();
  }
}
