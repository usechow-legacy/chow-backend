import { GenericRepository } from 'src/repositories/generic.repository';
import { Page } from './entities';
import { Knex } from 'knex';
import constants from 'src/constants';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PagesRepository extends GenericRepository<Page> {
  getAll(connection: Knex, project: string): Promise<Page[]> {
    return connection
      .withSchema(project)
      .from(constants.database.tables.tenant.pages);
  }
  get(connection: Knex, project: string, id: string): Promise<Page> {
    return connection
      .withSchema(project)
      .from(constants.database.tables.tenant.pages)
      .where({ id })[0];
  }
  create(connection: Knex, project: string, item: Page): Promise<Page> {
    return connection
      .withSchema(project)
      .from(constants.database.tables.tenant.pages)
      .insert(item);
  }
  update(
    connection: Knex,
    project: string,
    id: string,
    item: Page,
  ): Promise<Page> {
    return connection
      .withSchema(project)
      .from(constants.database.tables.tenant.pages)
      .where({ id })
      .update(item);
  }
  delete(connection: Knex, project: string, id: string): Promise<Page> {
    return connection
      .withSchema(project)
      .from(constants.database.tables.tenant.pages)
      .where({ id })
      .del();
  }
}
