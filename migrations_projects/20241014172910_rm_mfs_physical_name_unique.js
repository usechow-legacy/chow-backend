/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
const tableName = 'model_fields';

exports.default = (schemaName) => ({
    async up(knex) {
      return knex.schema
      .withSchema(schemaName)
      .raw(`
        ALTER TABLE ${schemaName}.${tableName}
        DROP CONSTRAINT ${tableName}_physical_name_unique 
        CASCADE
      `); 
    },
    async down(knex) {
      return knex.schema
      .withSchema(schemaName)
      .alterTable(tableName, (table) => {
        table.unique('physical_name');
      });
    }
  });
