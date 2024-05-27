import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('plans', (table) => {
    table.increments('id');
    table.string('name', 255).notNullable();
    table.string('stripe_id').notNullable().unique();
    table.integer('requests').notNullable();
    table.integer('storage').notNullable();
    table.integer('seats').notNullable();
    table.integer('roles').notNullable();
    table.integer('transactional_emails').notNullable();
    table.boolean('active').notNullable();
    table.boolean('overages').notNullable();
    table.timestamps(false, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('plans');
}
