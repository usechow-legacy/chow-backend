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
  getAll(connection: Knex): Promise<Section[]> {
    return connection(constants.database.tables.tenant.sections);
  }
  get(connection: Knex, id: string): Promise<Section> {
    return connection(constants.database.tables.tenant.sections).where({
      id,
    })[0];
  }
  create(connection: Knex, item: Section): Promise<Section> {
    return connection(constants.database.tables.tenant.sections).insert(item);
  }
  update(connection: Knex, id: string, item: Section): Promise<Section> {
    return connection(constants.database.tables.tenant.sections)
      .where({ id })
      .update(item);
  }
  delete(connection: Knex, id: string): Promise<Section> {
    return connection(constants.database.tables.tenant.sections)
      .where({ id })
      .del();
  }
}
