exports.up = function (knex) {
  return knex.schema.alterTable('model_fields', (table) => {
    table.boolean('multiple_values').notNullable().defaultTo(false);
  });
};
  
exports.down = function (knex) {
  return knex.schema.alterTable('model_fields', (table) => {
    table.dropColumn('multiple_values');
  });
};
  