exports.default = (schemaName) => ({
  async up(knex) {
    return knex.schema
      .withSchema(schemaName)
      .alterTable('relation_definitions', (table) => {
        table.integer('relation_label_field_id').unsigned().notNullable();
        table
          .foreign('relation_label_field_id')
          .references('id')
          .inTable(`${schemaName}.model_fields`)
          .onDelete('CASCADE');
      });
  },

  async down(knex) {
    return knex.schema
      .withSchema(schemaName)
      .alterTable('relation_definitions', (table) => {
        table.dropColumn('relation_label_field_id');
      });
  },
});
