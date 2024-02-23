exports.default = (schemaName) => ({
  async up(knex) {
    return knex.schema
      .withSchema(schemaName)
      .alterTable('model_fields', (table) => {
        table.string('placeholder', 255);
      });
  },
  async down(knex) {
    return knex.schema
      .withSchema(schemaName)
      .alterTable('model_fields', (table) => {
        table.dropColumn('placeholder');
      });
  },
});
