import { GenericRepository } from 'src/repositories/generic.repository';
import { Model } from './entities';
import { Knex } from 'knex';
import constants from 'src/constants';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ModelsRepository extends GenericRepository<Model> {
  getAll(connection: Knex.QueryBuilder): Promise<Model[]> {
    return connection.from(constants.database.tables.tenant.models);
  }
  get(connection: Knex.QueryBuilder, id: string): Promise<Model> {
    return connection
      .from(constants.database.tables.tenant.models)
      .where({ id })[0];
  }
  create(connection: Knex.QueryBuilder, item: Model): Promise<Model> {
    return connection
      .from(constants.database.tables.tenant.models)
      .insert(item);
  }
  update(
    connection: Knex.QueryBuilder,
    id: string,
    item: Model,
  ): Promise<Model> {
    return connection
      .from(constants.database.tables.tenant.models)
      .where({ id })
      .update(item);
  }
  delete(connection: Knex.QueryBuilder, id: string): Promise<Model> {
    return connection
      .from(constants.database.tables.tenant.models)
      .where({ id })
      .del();
  }
}
