import { Injectable } from '@nestjs/common';
import { Knex } from 'knex';
import { Project } from 'src/projects/entities';

@Injectable()
export abstract class GenericRepository<T> {
  abstract getAll(connection: Knex, project: string): Promise<T[]>;

  abstract get(connection: Knex, project: string, id: string): Promise<T>;

  abstract create(connection: Knex, project: string, item: T): Promise<T>;

  abstract update(
    connection: Knex,
    project: string,
    id: string,
    item: T,
  ): Promise<T>;

  abstract delete(connection: Knex, project: string, id: string): Promise<T>;
}
