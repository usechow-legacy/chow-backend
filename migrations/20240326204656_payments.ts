import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.table('projects', (table) => {
    table.string('stripe_product_id').nullable();
    table.boolean('active').defaultTo(false);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.table('projects', (table) => {
    table.dropColumn('stripe_product_id');
    table.dropColumn('active');
  });
}
