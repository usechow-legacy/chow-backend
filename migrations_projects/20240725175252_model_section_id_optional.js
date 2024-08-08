exports.default = (schemaName) => ({
  async up(knex) {
    return knex.schema.withSchema(schemaName).alterTable('models', (table) => {
      table.setNullable('section_id');
    });
  },
  async down(knex) {
    return knex.schema.withSchema(schemaName).alterTable('models', (table) => {
      table.dropNullable('section_id');
    });
  },
});
