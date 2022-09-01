import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.table('projects', (table) => {
    table.renameColumn('database_name', 'key');
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.table('projects', (table) => {
    table.renameColumn('key', 'database_name');
  });
}
