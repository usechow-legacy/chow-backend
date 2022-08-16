import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.table('admins', (table) => {
    table.string('token').defaultTo('');
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.table('admins', (table) => {
    table.dropColumn('token');
  });
}
