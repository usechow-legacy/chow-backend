import { GenericRepository } from 'src/repositories/generic.repository';
import { Knex } from 'knex';
import constants from 'src/constants';
import { Injectable } from '@nestjs/common';

class Section {
  id: number;
  logical_name: string;
  physical_name: string;
  section_for: 'model' | 'page';
  created_at: Date;
  updated_at: Date;
}

@Injectable()
export class SectionsRepository extends GenericRepository<Section> {
  getAll(connection: Knex.QueryBuilder): Promise<Section[]> {
    return connection.from(constants.database.tables.tenant.sections);
  }
  get(connection: Knex.QueryBuilder, id: string): Promise<Section> {
    return connection.from(constants.database.tables.tenant.sections).where({
      id,
    })[0];
  }
  create(connection: Knex.QueryBuilder, item: Section): Promise<Section> {
    return connection
      .from(constants.database.tables.tenant.sections)
      .insert(item);
  }
  update(
    connection: Knex.QueryBuilder,
    id: string,
    item: Section,
  ): Promise<Section> {
    return connection
      .from(constants.database.tables.tenant.sections)
      .where({ id })
      .update(item);
  }
  delete(connection: Knex.QueryBuilder, id: string): Promise<Section> {
    return connection
      .from(constants.database.tables.tenant.sections)
      .where({ id })
      .del();
  }
}
