/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.default = (schemaName) => ({
  async up(knex) {
    return knex.schema
      .withSchema(schemaName)
      .createTable('media', (table) => {
        table.increments('id').primary();
        table.string('name', 255).notNullable();
        table.string('resource_name').notNullable().unique();
        table.string('description', 255).notNullable();
        table.integer('media_type_id').unsigned().notNullable().defaultTo(1);
        table.timestamps(false, true);
      })
      .createTable('sections', (table) => {
        table.increments('id').primary();
        table.string('logical_name', 255).notNullable();
        table.string('physical_name', 255).notNullable().unique();
        table.timestamps(false, true);
      })
      .createTable('models', (table) => {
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
        table.timestamps(false, true);
      })
      .createTable('model_fields', (table) => {
        table.increments('id').primary();
        table.string('logical_name', 255).notNullable();
        table.string('physical_name', 255).notNullable();
        table.string('description', 255).notNullable();
        table.integer('type').unsigned().notNullable();
        table.integer('model_id').unsigned().notNullable();
        table
          .foreign('model_id')
          .references('id')
          .inTable(`${schemaName}.models`)
          .onDelete('CASCADE');
        table.boolean('required').notNullable().defaultTo(false);
        table.timestamps(false, true);
        table.unique(['model_id', 'physical_name']);
      });
  },
  async down(knex) {
    return knex.schema
      .withSchema(schemaName)
      .dropTable('media')
      .dropTable('sections')
      .dropTable('models')
      .dropTable('model_fields');
  },
});
