exports.up = function (knex) {
  return knex.schema
    .createTable('media_filetypes', (table) => {
      table.increments('id').primary();
      table.string('mimetype', 255).notNullable().unique();
      table.string('name', 255).notNullable();
    })
    .createTable('media', (table) => {
      table.increments('id').primary();
      table.string('name', 255).notNullable();
      table.string('path').notNullable().unique();
      table.string('description', 255).notNullable();
      table.integer('filetype_id').unsigned().notNullable().defaultTo(1);
      table
        .foreign('filetype_id')
        .references('id')
        .inTable('media_filetypes')
        .onDelete('CASCADE');
      table.timestamps(false, true);
    })
    .createTable('sections', (table) => {
      table.increments('id').primary();
      table.string('logical_name', 255).notNullable();
      table.string('physical_name', 255).notNullable().unique();
      table.timestamps(false, true);
    })
    .createTable('models', (table) => {
      table.increments('id').primary();
      table.string('logical_name', 255).notNullable();
      table.string('physical_name', 255).notNullable().unique();
      table.string('description', 255).notNullable();
      table.integer('section_id').unsigned().notNullable();
      table
        .foreign('section_id')
        .references('id')
        .inTable('sections')
        .onDelete('CASCADE');
      table.timestamps(false, true);
    })
    .createTable('model_fields', (table) => {
      table.increments('id').primary();
      table.string('logical_name', 255).notNullable();
      table.string('physical_name', 255).notNullable();
      table.string('description', 255).notNullable();
      table.integer('type').unsigned().notNullable();
      table.integer('model_id').unsigned().notNullable();
      table
        .foreign('model_id')
        .references('id')
        .inTable('models')
        .onDelete('CASCADE');
      table.boolean('required').notNullable().defaultTo(false);
      table.timestamps(false, true);
      table.unique(['model_id', 'physical_name']);
    })
    .then(() => {
      return knex('media_filetypes').insert(filetypesList);
    });
};

exports.down = function (knex) {
  return knex.schema
    .dropTable('media_filetypes')
    .dropTable('media')
    .dropTable('sections')
    .dropTable('models')
    .dropTable('model_fields');
};

const filetypesList = [
  { mimetype: 'application/octet-stream', name: 'FILE generic' },
  { mimetype: 'image/bmp', name: 'BMP image' },
  { mimetype: 'image/gif', name: 'GIF image' },
  { mimetype: 'image/jpeg', name: 'JPEG image' },
  { mimetype: 'image/png', name: 'PNG image' },
  { mimetype: 'image/webp', name: 'WEBP image' },
  { mimetype: 'video/x-msvideo', name: 'AVI video' },
  { mimetype: 'video/mp4', name: 'MP4 video' },
  { mimetype: 'video/mpeg', name: 'MPEG video' },
  { mimetype: 'application/pdf', name: 'PDF document' },
];
