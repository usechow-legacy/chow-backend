import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('reset_passwords', (table) => {
    table.increments('id');
    table.string('token', 64).notNullable();
    table.string('email').unsigned().notNullable().unique();
    table.foreign('email').references('email').inTable('admins');
    table.timestamp('expires_in').notNullable();
    table.timestamps(false, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('reset_passwords');
}
