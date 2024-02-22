/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.default = (schemaName) => ({
  async up(knex) {
    return knex.schema
      .withSchema(schemaName)
      .createTable('relation_definitions', (table) => {
        table.increments('id').primary();
        table.integer('model_1').unsigned().notNullable();
        table
          .foreign('model_1')
          .references('id')
          .inTable(`${schemaName}.models`)
          .onDelete('CASCADE');
        table.integer('model_2').unsigned().notNullable();
        table
          .foreign('model_2')
          .references('id')
          .inTable(`${schemaName}.models`)
          .onDelete('CASCADE');
        table.integer('model_field_id').unsigned().notNullable();
        table
          .foreign('model_field_id')
          .references('id')
          .inTable(`${schemaName}.model_fields`)
          .onDelete('CASCADE');
        table.timestamps(false, true);
      })
      .createTable('relations', (table) => {
        table.increments('id').primary();
        table.integer('id_1').unsigned().notNullable();
        table.integer('id_2').unsigned().notNullable();
        table.integer('relation_definition_id').unsigned().notNullable();
        table
          .foreign('relation_definition_id')
          .references('id')
          .inTable(`${schemaName}.relation_definitions`)
          .onDelete('CASCADE');
        table.timestamps(false, true);
      });
  },
  async down(knex) {
    return knex.schema
      .withSchema(schemaName)
      .dropTable('relations')
      .dropTable('relation_definitions');
  },
});
