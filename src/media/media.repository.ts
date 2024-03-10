import { GenericRepository } from 'src/repositories/generic.repository';
import { Knex } from 'knex';
import constants from 'src/constants';
import { Injectable } from '@nestjs/common';

class Media {
  id: number;
  name: string;
  resource_name: string;
  description: string;
  media_type_id: number;
  size: number;
  created_at: Date;
  updated_at: Date;
}

@Injectable()
export class MediaRepository extends GenericRepository<Media> {
  getAll(connection: Knex, project: string): Promise<Media[]> {
    return connection
      .withSchema(project)
      .from(constants.database.tables.tenant.media);
  }
  get(connection: Knex, project: string, id: string): Promise<Media> {
    return connection
      .withSchema(project)
      .from(constants.database.tables.tenant.media)
      .where({ id })[0];
  }
  create(connection: Knex, project: string, item: Media): Promise<Media> {
    return connection
      .withSchema(project)
      .from(constants.database.tables.tenant.media)
      .insert(item);
  }
  update(
    connection: Knex,
    project: string,
    id: string,
    item: Media,
  ): Promise<Media> {
    return connection
      .withSchema(project)
      .from(constants.database.tables.tenant.media)
      .where({ id })
      .update(item);
  }
  delete(connection: Knex, project: string, id: string): Promise<Media> {
    return connection
      .withSchema(project)
      .from(constants.database.tables.tenant.media)
      .where({ id })
      .del();
  }
}
