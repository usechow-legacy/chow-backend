/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function (knex) {
  return knex.schema
    .createTable('pages', (table) => {
      table.increments('id').primary();
      table.string('logical_name', 255).notNullable();
      table.string('physical_name', 255).notNullable().unique();
      table.string('description', 255).notNullable();
      table.integer('section_id').unsigned().notNullable();
      table
        .foreign('section_id')
        .references('id')
        .inTable('sections')
        .onDelete('CASCADE');
      table.timestamps(false, true);
    })
    .alterTable('sections', (table) => {
      table.string('section_type');
    });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function (knex) {
  return knex.schema.dropTable('pages').alterTable('sections', (table) => {
    table.dropColumn('section_type');
  });
};
