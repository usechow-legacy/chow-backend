import { GenericRepository } from 'src/repositories/generic.repository';
import { Project } from './entities';
import { Knex } from 'knex';
import constants from 'src/constants';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProjectsRepository extends GenericRepository<Project> {
  getAll(connection: Knex.QueryBuilder): Promise<Project[]> {
    return connection.from(constants.database.tables.main.projects);
  }
  get(connection: Knex.QueryBuilder, id: string): Promise<Project> {
    return connection
      .from(constants.database.tables.main.projects)
      .where({ id })[0];
  }
  create(connection: Knex.QueryBuilder, item: Project): Promise<Project> {
    return connection
      .from(constants.database.tables.main.projects)
      .insert(item);
  }
  update(
    connection: Knex.QueryBuilder,
    id: string,
    item: Project,
  ): Promise<Project> {
    return connection
      .from(constants.database.tables.main.projects)
      .where({ id })
      .update(item);
  }
  delete(connection: Knex.QueryBuilder, id: string): Promise<Project> {
    return connection
      .from(constants.database.tables.main.projects)
      .where({ id })
      .del();
  }
}
