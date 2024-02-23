/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.default = (schemaName) => ({
  async up(knex) {
    return knex.schema
      .withSchema(schemaName)
      .table('relation_definitions', (table) => {
        table.string('relation_type', 3).notNullable();
      });
  },
  async down(knex) {
    return knex.schema
      .withSchema(schemaName)
      .table('relation_definitions', (table) => {
        table.dropColumn('relation_type');
      });
  },
});
