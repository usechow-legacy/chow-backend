import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('invites', (table) => {
    table.increments('id');
    table.string('token', 255).notNullable().unique();
    table.string('receiver_email', 255).notNullable();
    table.integer('sender_id').unsigned().notNullable();
    table.foreign('sender_id').references('id').inTable('admins');
    table.integer('project_id').unsigned().notNullable();
    table.foreign('project_id').references('id').inTable('projects');
    table.timestamps(false, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('invites');
}
