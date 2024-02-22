/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.default = (schemaName) => ({
  async up(knex) {
    return knex.schema
      .withSchema(schemaName)
      .createTable('pages', (table) => {
        table.increments('id').primary();
        table.string('logical_name', 255).notNullable();
        table.string('physical_name', 255).notNullable().unique();
        table.string('description', 255).notNullable();
        table.integer('section_id').unsigned().notNullable();
        table
          .foreign('section_id')
          .references('id')
          .inTable(`${schemaName}.sections`)
          .onDelete('CASCADE');
        table.string('path', 255).notNullable();
        table.timestamps(false, true);
      })
      .createTable('page_fields', (table) => {
        table.increments('id').primary();
        table.string('logical_name', 255).notNullable();
        table.string('physical_name', 255).notNullable();
        table.string('description', 255).notNullable();
        table.integer('type').unsigned().notNullable();
        table.integer('page_id').unsigned().notNullable();
        table
          .foreign('page_id')
          .references('id')
          .inTable(`${schemaName}.pages`)
          .onDelete('CASCADE');
        table.boolean('required').notNullable().defaultTo(false);
        table.timestamps(false, true);
        table.unique(['page_id', 'physical_name']);
        table.string('placeholder', 255);
      })
      .alterTable('sections', (table) => {
        table.string('section_for');
      })
      .alterTable('relation_definitions', (table) => {
        table.renameColumn('model_1', 'source');
        table.renameColumn('model_2', 'model');
        table.string('relation_for');
      });
  },
  async down(knex) {
    return knex.schema
      .withSchema(schemaName)
      .dropTable('page_fields')
      .dropTable('pages')
      .alterTable('sections', (table) => {
        table.dropColumn('section_for');
      })
      .alterTable('relation_definitions', (table) => {
        table.renameColumn('source', 'model_1');
        table.renameColumn('model', 'model_2');
        table.dropColumn('relation_for');
      });
  },
});
