import { Injectable } from '@nestjs/common';
import { Knex } from 'knex';

@Injectable()
export abstract class GenericRepository<T> {
  abstract getAll(connection: Knex): Promise<T[]>;

  abstract get(id: string): Promise<T>;

  abstract create(item: T): Promise<T>;

  abstract update(id: string, item: T): Promise<T>;

  abstract delete(id: string): Promise<T>;
}
