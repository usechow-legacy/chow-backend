exports.default = (schemaName) => ({
  async up(knex) {
    return knex.schema
      .withSchema(schemaName)
      .alterTable('media', (table) => {
        table.bigInteger('size').notNullable();
      });
  },
  async down(knex) {
    return knex.schema
      .withSchema(schemaName)
      .alterTable('media', (table) => {
        table.dropColumn('size');
      });
  },
});
