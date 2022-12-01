import { Knex } from 'knex';
import { FileType } from '../src/utils/file-type.enum';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('media', (table) => {
    table.increments('id');
    table.string('name', 100).notNullable();
    table.string('path').notNullable().unique();
    table.integer('project_id').unsigned();
    table.foreign('project_id').references('id').inTable('projects');
    table.enu('type', Object.values(FileType)).defaultTo(FileType.FILE);
    table.timestamps(false, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('media');
}
