import { GenericRepository } from 'src/repositories/generic.repository';
import { Page } from './entities';
import { Knex } from 'knex';
import constants from 'src/constants';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PagesRepository extends GenericRepository<Page> {
  getAll(connection: Knex.QueryBuilder): Promise<Page[]> {
    return connection.from(constants.database.tables.tenant.pages);
  }
  get(connection: Knex.QueryBuilder, id: string): Promise<Page> {
    return connection
      .from(constants.database.tables.tenant.pages)
      .where({ id })[0];
  }
  create(connection: Knex.QueryBuilder, item: Page): Promise<Page> {
    return connection.from(constants.database.tables.tenant.pages).insert(item);
  }
  update(connection: Knex.QueryBuilder, id: string, item: Page): Promise<Page> {
    return connection
      .from(constants.database.tables.tenant.pages)
      .where({ id })
      .update(item);
  }
  delete(connection: Knex.QueryBuilder, id: string): Promise<Page> {
    return connection
      .from(constants.database.tables.tenant.pages)
      .where({ id })
      .del();
  }
}
