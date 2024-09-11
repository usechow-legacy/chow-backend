/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */

exports.default = (schemaName) => ({
  async up(knex) {
    return knex.schema.withSchema(schemaName).alterTable('pages', (table) => {
      table.integer('section_id').unsigned().setNullable().alter();
    });
  },

  async down(knex) {
    return knex.schema.withSchema(schemaName).alterTable('pages', (table) => {
      table.integer('section_id').unsigned().notNullable().alter();
    });
  },
});
