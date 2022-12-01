import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('logos', (table) => {
    table.increments('id');
    table.string('name', 255).notNullable();
    table.string('path', 255).notNullable();
    table.timestamps(false, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('logos');
}
