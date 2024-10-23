/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.default = (schemaName) => ({
  async up(knex) {
    return knex.schema
      .withSchema(schemaName)
      .createTable('entities', (table) => {
        table.increments('id').primary();
        table.string('logical_name', 255).notNullable();
        table.string('physical_name', 255).notNullable();
        table.string('description', 255);
        table.integer('section').unsigned().nullable();
        table.foreign('section').references('id').inTable(`${schemaName}.sections`).onDelete('CASCADE');
        table.string('entity_type').unsigned().notNullable();
        table.foreign('entity_type').references('name').inTable('entity_types');
        table.unique(['physical_name', 'entity_type']);
        table.timestamps(false, true);
      })
      .createTable('fields', (table) => {
        table.increments('id').primary();
        table.string('logical_name', 255).notNullable();
        table.string('physical_name', 255).notNullable();
        table.string('description', 255);
        table.integer('type').unsigned().notNullable();
        table.integer('entity').notNullable();
        table.foreign('entity').references('id').inTable(`${schemaName}.entities`).onDelete('CASCADE');
        table.string('placeholder', 255);
        table.integer('source_field');
        table.foreign('source_field').references('id').inTable(`${schemaName}.fields`);
        table.boolean('required').notNullable().defaultTo(false);
        table.boolean('multiple_values').notNullable().defaultTo(false);
        table.unique(['entity', 'physical_name']);
        table.timestamps(false, true);
      })
      .alterTable('sections', (table) => {
        table.dropColumn('section_for');
        table.string('entity_type').unsigned().nullable();
        table.foreign('entity_type').references('name').inTable('entity_types');
      })
      .createTable('relations', (table) => {
        table.increments('id').primary();
        table.enu('type', ['1x1', '1xN', 'NxN'], {
          useNative: true,
          enumName: 'relation_type',
        });
        table.string('relation_table').notNullable();

        table.integer('field').notNullable();
        table.foreign('field').references('id').inTable(`${schemaName}.fields`);

        table.integer('display_field').notNullable();
        table.foreign('display_field').references('id').inTable(`${schemaName}.fields`);

        table.integer('source').notNullable();
        table.foreign('source').references('id').inTable(`${schemaName}.entities`);

        table.integer('target').notNullable();
        table.foreign('target').references('id').inTable(`${schemaName}.entities`);

        table.timestamps(false, true);
      });
  },

  async down(knex) {
    return knex.schema
      .withSchema(schemaName)
      .dropTable('entities')
      .dropTable('fields')
      .alterTable('sections', (table) => {
        table.string('section_for');
        table.dropColumn('entity_type');
      })
      .alterTable('relations', (table) => {
        table.dropColumn('source');
        table.dropColumn('target');
      });
  },
});
