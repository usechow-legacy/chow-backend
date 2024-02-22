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
      table.boolean('multiple_values').notNullable().defaultTo(false);
    })
    .table('relation_definitions', (table) => {
      table.dropForeign('source', 'relation_definitions_model_1_foreign');
      table.dropForeign('model_field_id');
      table.renameColumn('model_field_id', 'field_id');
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
      table.dropColumn('multiple_values');
    })
    .alterTable('relation_definitions', (table) => {
      //   table
      //     .foreign('source', 'relation_definitions_model_1_foreign')
      //     .references('id')
      //     .inTable('models')
      //     .onDelete('CASCADE');
      //   table.renameColumn('field_id', 'model_field_id');
      //   table
      //     .foreign('model_field_id')
      //     .references('id')
      //     .inTable('model_fields')
      //     .onDelete('CASCADE');
    });
};
