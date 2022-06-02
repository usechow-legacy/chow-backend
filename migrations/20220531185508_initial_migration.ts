import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema
    .createTable('admins', (table) => {
      table.increments('id');
      table.string('firstname', 255).notNullable();
      table.string('lastname', 255).notNullable();
      table.string('username', 255).notNullable().unique();
      table.string('email', 255).notNullable().unique();
      table.string('hash').notNullable();
      table.timestamps(false, true);
    })
    .createTable('projects', (table) => {
      table.increments('id');
      table.string('logical_name', 255).notNullable();
      table.string('physical_name', 255).notNullable().unique();
      table.string('database_name', 255).notNullable().unique();
      table.timestamps(false, true);
    })
    .createTable('project_admins', (table) => {
      table.increments('id');
      table.integer('admin_id').unsigned().notNullable();
      table.integer('project_id').unsigned().notNullable();
      table.foreign('admin_id').references('id').inTable('admins');
      table.foreign('project_id').references('id').inTable('projects');
      table.timestamps(false, true);
    });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema
    .dropTable('project_admins')
    .dropTable('projects')
    .dropTable('admins');
}
