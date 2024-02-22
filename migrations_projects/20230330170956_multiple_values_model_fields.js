exports.default = (schemaName) => ({
  async up(knex) {
    return knex.schema
      .withSchema(schemaName)
      .alterTable('model_fields', (table) => {
        table.boolean('multiple_values').notNullable().defaultTo(false);
      });
  },
  async down(knex) {
    return knex.schema
      .withSchema(schemaName)
      .alterTable('model_fields', (table) => {
        table.dropColumn('multiple_values');
      });
  },
});
