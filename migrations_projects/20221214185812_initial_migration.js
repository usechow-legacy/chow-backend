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
        table.bigInteger('size').notNullable();
        table.timestamps(false, true);
      })
      .createTable('sections', (table) => {
        table.increments('id').primary();
        table.string('logical_name', 255).notNullable();
        table.string('physical_name', 255).notNullable().unique();
        table.string('section_for');
        table.timestamps(false, true);
      })
      .createTable('models', (table) => {
        table.increments('id').primary();
        table.string('logical_name', 255).notNullable();
        table.string('physical_name', 255).unique().notNullable();
        table.string('description', 255).notNullable();
        table.integer('section_id').unsigned().nullable();
        table.foreign('section_id').references('id').inTable(`${schemaName}.sections`).onDelete('CASCADE');
        table.timestamps(false, true);
      })
      .createTable('model_fields', (table) => {
        table.increments('id').primary();
        table.string('logical_name', 255).notNullable();
        table.string('physical_name', 255).unique().notNullable();
        table.string('description', 255).notNullable();
        table.integer('type').unsigned().notNullable();
        table.integer('model_id').unsigned().notNullable();
        table.foreign('model_id').references('id').inTable(`${schemaName}.models`).onDelete('CASCADE');
        table.string('placeholder', 255);
        table.boolean('required').notNullable().defaultTo(false);
        table.boolean('multiple_values').notNullable().defaultTo(false);
        table.timestamps(false, true);
        table.unique(['model_id', 'physical_name']);
      })
      .createTable('relations', (table) => {
        table.increments('id').primary();
        table.string('source_model').notNullable();
        table.foreign('source_model').references('physical_name').inTable(`${schemaName}.models`);
        table.string('destination_model').notNullable();
        table.foreign('destination_model').references('physical_name').inTable(`${schemaName}.models`);
        table.enu('type', ['1x1', '1xN', 'NxN'], {
          useNative: true,
          enumName: 'relation_type',
        });
        table.string('field').notNullable();
        table.foreign('field').references('physical_name').inTable(`${schemaName}.model_fields`);
        table.string('relation_table').notNullable();
        table.string('display_field').notNullable();
        table.foreign('display_field').references('physical_name').inTable(`${schemaName}.model_fields`);
        table.timestamps(false, true);
      })
      .createTable('pages', (table) => {
        table.increments('id').primary();
        table.string('logical_name', 255).notNullable();
        table.string('physical_name', 255).notNullable().unique();
        table.string('description', 255).notNullable();
        table.integer('section_id').unsigned().notNullable();
        table.foreign('section_id').references('id').inTable(`${schemaName}.sections`).onDelete('CASCADE');
        table.timestamps(false, true);
      })
      .createTable('page_fields', (table) => {
        table.increments('id').primary();
        table.string('logical_name', 255).notNullable();
        table.string('physical_name', 255).notNullable();
        table.string('description', 255).notNullable();
        table.integer('type').unsigned().notNullable();
        table.integer('page_id').unsigned().notNullable();
        table.foreign('page_id').references('id').inTable(`${schemaName}.pages`).onDelete('CASCADE');
        table.boolean('required').notNullable().defaultTo(false);
        table.timestamps(false, true);
        table.unique(['page_id', 'physical_name']);
        table.text('content').defaultTo('');
        table.boolean('multiple_values').notNullable().defaultTo(false);
        table.string('placeholder', 255);
      });
  },
  async down(knex) {
    return knex.schema
      .withSchema(schemaName)
      .dropTable('media')
      .dropTable('sections')
      .dropTable('models')
      .dropTable('model_fields')
      .dropTable('relations');
  },
});
