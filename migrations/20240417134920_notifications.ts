import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('notifications', (table) => {
    table.increments('id');
    table.string('description', 255);
    table.enum('type', ['INVITE', 'PROJECT', 'HANDLER', 'SYSTEM']);
    table.integer('admin_id').unsigned().nullable();
    table.foreign('admin_id').references('id').inTable('admins').onDelete('CASCADE');
    table.boolean('read').defaultTo(false);
    table.timestamps(false, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('notifications');
}
