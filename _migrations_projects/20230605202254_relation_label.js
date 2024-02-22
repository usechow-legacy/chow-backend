exports.up = function (knex) {
  return knex.schema.alterTable('relation_definitions', (table) => {
    table.integer('relation_label_field_id').unsigned().notNullable();
    table
      .foreign('relation_label_field_id')
      .references('id')
      .inTable('model_fields')
      .onDelete('CASCADE');
  });
};

exports.down = function (knex) {
  return knex.schema.alterTable('relation_definitions', (table) => {
    table.dropColumn('relation_label_field_id');
  });
};
