import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('beta_invites', (table) => {
    table.increments('id');
    table.string('email', 255).notNullable().unique();
    table.string('code', 6).notNullable().unique();
    table.timestamps(false, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  knex.schema.dropTable('beta_invites');
}
