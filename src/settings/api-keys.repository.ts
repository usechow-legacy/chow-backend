import { GenericRepository } from 'src/repositories/generic.repository';
import { APIKey } from './entities';
import { Knex } from 'knex';
import constants from 'src/constants';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ApiKeysRepository extends GenericRepository<APIKey> {
  getAll(connection: Knex.QueryBuilder): Promise<APIKey[]> {
    return connection.from(constants.database.tables.main.api_keys);
  }
  get(connection: Knex.QueryBuilder, id: string): Promise<APIKey> {
    return connection.from(constants.database.tables.main.api_keys).where({
      id,
    })[0];
  }
  create(connection: Knex.QueryBuilder, item: APIKey): Promise<APIKey> {
    return connection
      .from(constants.database.tables.main.api_keys)
      .insert(item);
  }
  update(
    connection: Knex.QueryBuilder,
    id: string,
    item: APIKey,
  ): Promise<APIKey> {
    return connection
      .from(constants.database.tables.main.api_keys)
      .where({ id })
      .update(item);
  }
  delete(connection: Knex.QueryBuilder, id: string): Promise<APIKey> {
    return connection
      .from(constants.database.tables.main.api_keys)
      .where({ id })
      .del();
  }
}
