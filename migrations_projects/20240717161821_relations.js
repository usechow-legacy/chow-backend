exports.default = (schemaName) => ({
  async up(knex) {
    return knex.schema
      .withSchema(schemaName)
      .renameTable('relations', 'old_relations')
      .createTable('relations', (table) => {
        table.increments('id').primary();
        table.string('source_model').notNullable();
        table.foreign('source_model').references('physical_name').inTable(`${schemaName}.models`);
        table.string('destination_model').notNullable();
        table.foreign('destination_model').references('physical_name').inTable(`${schemaName}.models`);
        table.enu('type', ['1x1', '1xN', 'NxN'], {
          useNative: true,
          enumName: 'relation_type',
        });
        table.string('field').notNullable();
        table.foreign('field').references('physical_name').inTable(`${schemaName}.model_fields`);
        table.string('relation_table').notNullable();
        table.string('display_field').notNullable();
        table.foreign('display_field').references('physical_name').inTable(`${schemaName}.model_fields`);
        table.timestamps(false, true);
      });
  },
  async down(knex) {
    return knex.schema.withSchema(schemaName).dropTable('relations').renameTable('old_relations', 'relations');
  },
});
