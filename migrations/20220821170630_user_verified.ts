import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema
    .createTable('verification_codes', (table) => {
      table.increments('id');
      table.string('code', 6).notNullable();
      table.string('email').unsigned().notNullable().unique();
      table.foreign('email').references('email').inTable('admins');
      table.timestamp('expires_in').notNullable();
      table.timestamps(false, true);
    })
    .table('admins', (table) => {
      table.boolean('verified').notNullable().defaultTo(false);
    });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema
    .dropTable('verification_codes')
    .table('admins', (table) => {
      table.dropColumn('verified');
    });
}
