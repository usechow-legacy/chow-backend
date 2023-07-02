import { GenericRepository } from 'src/repositories/generic.repository';
import { Model } from './entities';
import { Knex } from 'knex';
import constants from 'src/constants';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ModelsRepository extends GenericRepository<Model> {
  getAll(connection: Knex): Promise<Model[]> {
    return connection(constants.database.tables.tenant.models);
  }
  get(id: string): Promise<Model> {
    throw new Error('Method not implemented.');
  }
  create(item: Model): Promise<Model> {
    throw new Error('Method not implemented.');
  }
  update(id: string, item: Model): Promise<Model> {
    throw new Error('Method not implemented.');
  }
  delete(id: string): Promise<Model> {
    throw new Error('Method not implemented.');
  }
}
