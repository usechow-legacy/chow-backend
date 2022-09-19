import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.table('projects', (table) => {
    table.integer('logo_id').unsigned();
    table.foreign('logo_id').references('id').inTable('logos');
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.table('projects', (table) => {
    table.dropColumn('logo_id');
  });
}
