import { Injectable } from '@nestjs/common';
import { Knex } from 'knex';

@Injectable()
export abstract class GenericRepository<T> {
  abstract getAll(connection: Knex): Promise<T[]>;

  abstract get(connection: Knex, id: string): Promise<T>;

  abstract create(connection: Knex, item: T): Promise<T>;

  abstract update(connection: Knex, id: string, item: T): Promise<T>;

  abstract delete(connection: Knex, id: string): Promise<T>;
}
