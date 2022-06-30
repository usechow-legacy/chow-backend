import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('field_types', (table) => {
    table.increments('id');
    table.string('logical_name', 255).notNullable();
    table.string('physical_name', 255).notNullable();
    table.timestamps(false, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('field_types');
}
