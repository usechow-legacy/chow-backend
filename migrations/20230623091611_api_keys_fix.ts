import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.table('api_keys', (table) => {
    table.dropForeign('project_id');
    table
      .foreign('project_id')
      .references('id')
      .inTable('projects')
      .onDelete('CASCADE');
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.table('api_keys', (table) => {
    table.dropForeign('project_id');
    table.foreign('project_id').references('id').inTable('projects');
  });
}
