import { Injectable } from '@nestjs/common';
import { Knex } from 'knex';

@Injectable()
export abstract class GenericRepository<T> {
  abstract getAll(connection: Knex.QueryBuilder): Promise<T[]>;

  abstract get(connection: Knex.QueryBuilder, id: string): Promise<T>;

  abstract create(connection: Knex.QueryBuilder, item: T): Promise<T>;

  abstract update(
    connection: Knex.QueryBuilder,
    id: string,
    item: T,
  ): Promise<T>;

  abstract delete(connection: Knex.QueryBuilder, id: string): Promise<T>;
}
