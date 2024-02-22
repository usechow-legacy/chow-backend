exports.up = function (knex) {
  return knex.schema.alterTable('model_fields', (table) => {
    table.string('placeholder', 255);
  });
};

exports.down = function (knex) {
  return knex.schema.alterTable('model_fields', (table) => {
    table.dropColumn('placeholder');
  });
};
