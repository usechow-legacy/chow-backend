import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.table('api_keys', (table) => {
    table.string('type', 6).notNullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.table('api_keys', (table) => {
    table.dropColumn('type');
  });
}
