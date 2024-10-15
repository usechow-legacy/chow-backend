/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.default = (schemaName) => ({
  async up(knex) {
    return knex.schema.withSchema(schemaName).alterTable('model_fields', (table) => {
      table.string('source_field');
      table.foreign('source_field').references('physical_name').inTable(`${schemaName}.model_fields`);
    });
  },
  async down(knex) {
    knex.schema.withSchema(schemaName).alterTable('model_fields', (table) => {
      table.dropColumn('source_field');
    });
  },
});
