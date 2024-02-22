import { GenericRepository } from 'src/repositories/generic.repository';
import { Admin } from './entities';
import { Knex } from 'knex';
import constants from 'src/constants';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AdminsRepository extends GenericRepository<Admin> {
  getAll(connection: Knex.QueryBuilder): Promise<Admin[]> {
    return connection.from(constants.database.tables.main.admins);
  }
  get(connection: Knex.QueryBuilder, id: string): Promise<Admin> {
    return connection
      .from(constants.database.tables.main.admins)
      .where({ id })[0];
  }
  create(connection: Knex.QueryBuilder, item: Admin): Promise<Admin> {
    return connection.from(constants.database.tables.main.admins).insert(item);
  }
  update(
    connection: Knex.QueryBuilder,
    id: string,
    item: Admin,
  ): Promise<Admin> {
    return connection
      .from(constants.database.tables.main.admins)
      .where({ id })
      .update(item);
  }
  delete(connection: Knex.QueryBuilder, id: string): Promise<Admin> {
    return connection
      .from(constants.database.tables.main.admins)
      .where({ id })
      .del();
  }
}
