import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('api_keys', (table) => {
    table.increments('id');
    table.string('name', 255).notNullable();
    table.string('description', 255).notNullable();
    table.string('api_key', 255).notNullable().unique();
    table.string('type', 6).notNullable();
    table.integer('project_id').unsigned().notNullable();
    table.foreign('project_id').references('id').inTable('projects').onDelete('CASCADE');
    table.timestamps(false, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('api_keys');
}
