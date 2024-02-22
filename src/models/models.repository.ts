import { GenericRepository } from 'src/repositories/generic.repository';
import { Model } from './entities';
import { Knex } from 'knex';
import constants from 'src/constants';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ModelsRepository extends GenericRepository<Model> {
  getAll(connection: Knex, project: string): Promise<Model[]> {
    console.log(
      connection
        .withSchema(project)
        .from(constants.database.tables.tenant.models)
        .toSQL(),
    );
    return connection
      .withSchema(project)
      .from(constants.database.tables.tenant.models);
  }

  get(connection: Knex, project: string, id: string): Promise<Model> {
    return connection
      .withSchema(project)
      .from(constants.database.tables.tenant.models)
      .where({ id })[0];
  }

  create(connection: Knex, project: string, item: Model): Promise<Model> {
    return connection
      .withSchema(project)
      .from(constants.database.tables.tenant.models)
      .insert(item);
  }

  update(
    connection: Knex,
    project: string,
    id: string,
    item: Model,
  ): Promise<Model> {
    return connection
      .withSchema(project)
      .from(constants.database.tables.tenant.models)
      .where({ id })
      .update(item);
  }

  delete(connection: Knex, project: string, id: string): Promise<Model> {
    return connection
      .withSchema(project)
      .from(constants.database.tables.tenant.models)
      .where({ id })
      .del();
  }
}
