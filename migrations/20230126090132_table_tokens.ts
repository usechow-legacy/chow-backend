import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema
    .createTable('tokens', (table) => {
      table.increments('id');
      table.string('token').notNullable();
      table.integer('admin_id').unsigned().notNullable();
      table.foreign('admin_id').references('id').inTable('admins');
      table.string('client_id').notNullable();
      table.timestamps(false, true);
    })
    .table('admins', (table) => {
      table.dropColumn('token');
    });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('tokens').table('admins', (table) => {
    table.string('token').defaultTo('');
  });
}
