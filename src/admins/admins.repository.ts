import { GenericRepository } from 'src/repositories/generic.repository';
import { Admin } from './entities';
import { Knex } from 'knex';
import constants from 'src/constants';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AdminsRepository extends GenericRepository<Admin> {
  getAll(connection: Knex): Promise<Admin[]> {
    return connection(constants.database.tables.main.admins);
  }
  get(connection: Knex, id: string): Promise<Admin> {
    return connection(constants.database.tables.main.admins).where({ id })[0];
  }
  create(connection: Knex, item: Admin): Promise<Admin> {
    return connection(constants.database.tables.main.admins).insert(item);
  }
  update(connection: Knex, id: string, item: Admin): Promise<Admin> {
    return connection(constants.database.tables.main.admins)
      .where({ id })
      .update(item);
  }
  delete(connection: Knex, id: string): Promise<Admin> {
    return connection(constants.database.tables.main.admins)
      .where({ id })
      .del();
  }
}
