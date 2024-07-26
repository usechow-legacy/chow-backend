import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

class Section {
  id: number;
  logical_name: string;
  physical_name: string;
  section_for: 'model' | 'page';
  created_at: Date;
  updated_at: Date;
}

@Injectable()
export class SectionsRepository {
  constructor(
    private databaseService: DatabaseService,
    @InjectPinoLogger(SectionsRepository.name)
    private readonly logger: PinoLogger,
  ) {}

  findAll(project: string) {
    // TODO: check data & return type
    return this.databaseService.connection.withSchema(project).from('sections');
  }

  // getAll(connection: Knex, project: string): Promise<Section[]> {
  //   return connection.withSchema(project).from(constants.database.tables.tenant.sections);
  // }
  // get(connection: Knex, project: string, id: string): Promise<Section> {
  //   return connection.withSchema(project).from(constants.database.tables.tenant.sections).where({
  //     id,
  //   })[0];
  // }
  // create(connection: Knex, project: string, item: Section): Promise<Section> {
  //   return connection.withSchema(project).from(constants.database.tables.tenant.sections).insert(item);
  // }
  // update(connection: Knex, project: string, id: string, item: Section): Promise<Section> {
  //   return connection.withSchema(project).from(constants.database.tables.tenant.sections).where({ id }).update(item);
  // }
  // delete(connection: Knex, project: string, id: string): Promise<Section> {
  //   return connection.withSchema(project).from(constants.database.tables.tenant.sections).where({ id }).del();
  // }
}
