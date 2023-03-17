import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema
    .createTable('media_types', (table) => {
      table.increments('id').primary();
      table.string('name', 255).notNullable();
      table.string('mimetype', 255).notNullable().unique();
    })
    .then(() => {
      return knex('media_types').insert(mediaTypesList);
    });
}

const mediaTypesList = [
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

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('media_types');
}
