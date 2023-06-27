/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function (knex) {
  return knex.schema
    .alterTable('pages', (table) => {
      table.dropColumn('path');
    })
    .alterTable('page_fields', (table) => {
      table.text('content').defaultTo('');
    });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function (knex) {
  return knex.schema
    .alterTable('pages', (table) => {
      table.string('path', 255).notNullable().defaultTo('');
    })
    .alterTable('page_fields', (table) => {
      table.dropColumn('content');
    });
};
