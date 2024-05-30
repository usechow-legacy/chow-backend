import { Knex } from 'knex';
import { FileType } from '../src/utils/file-type.enum';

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

export async function up(knex: Knex): Promise<void> {
  return knex.schema
    .createTable('admins', (table) => {
      table.increments('id');
      table.string('firstname', 255).notNullable();
      table.string('lastname', 255).notNullable();
      table.string('email', 255).notNullable().unique();
      table.string('hash').notNullable();
      table.boolean('verified').notNullable().defaultTo(false);
      table.timestamps(false, true);
    })
    .createTable('logos', (table) => {
      table.increments('id');
      table.string('name', 255).notNullable();
      table.string('path', 255).notNullable();
      table.timestamps(false, true);
    })
    .createTable('projects', (table) => {
      table.increments('id');
      table.string('logical_name', 255).notNullable();
      table.string('physical_name', 255).notNullable().unique();
      table.integer('logo_id').unsigned();
      table.foreign('logo_id').references('id').inTable('logos');
      table.string('stripe_customer_id').nullable();
      table.boolean('active').defaultTo(false);
      table.timestamps(false, true);
    })
    .createTable('project_admins', (table) => {
      table.increments('id');
      table.integer('admin_id').unsigned().notNullable();
      table.integer('project_id').unsigned().notNullable();
      table.foreign('admin_id').references('id').inTable('admins');
      table.foreign('project_id').references('id').inTable('projects');
      table.timestamps(false, true);
    })
    .createTable('reset_passwords', (table) => {
      table.increments('id');
      table.string('token', 64).notNullable();
      table.string('email').unsigned().notNullable().unique();
      table.foreign('email').references('email').inTable('admins');
      table.timestamp('expires_in').notNullable();
      table.timestamps(false, true);
    })
    .createTable('verification_codes', (table) => {
      table.increments('id');
      table.string('code', 255).notNullable();
      table.string('email').unsigned().notNullable().unique();
      table.foreign('email').references('email').inTable('admins');
      table.timestamp('expires_in').notNullable();
      table.timestamps(false, true);
    })
    .createTable('media', (table) => {
      table.increments('id');
      table.string('name', 100).notNullable();
      table.string('path').notNullable().unique();
      table.integer('project_id').unsigned();
      table.foreign('project_id').references('id').inTable('projects');
      table.enu('type', Object.values(FileType)).defaultTo(FileType.FILE);
      table.timestamps(false, true);
    })

    .createTable('tokens', (table) => {
      table.increments('id');
      table.string('token').notNullable();
      table.integer('admin_id').unsigned().notNullable();
      table.foreign('admin_id').references('id').inTable('admins');
      table.string('client_id').notNullable();
      table.timestamps(false, true);
    })
    .createTable('api_keys', (table) => {
      table.increments('id');
      table.string('name', 255).notNullable();
      table.string('description', 255).notNullable();
      table.string('api_key', 255).notNullable().unique();
      table.string('type', 6).notNullable();
      table.integer('project_id').unsigned().notNullable();
      table.foreign('project_id').references('id').inTable('projects').onDelete('CASCADE');
      table.timestamps(false, true);
    })
    .createTable('invites', (table) => {
      table.increments('id');
      table.string('token', 255).notNullable().unique();
      table.string('receiver_email', 255).notNullable();
      table.integer('sender_id').unsigned().notNullable();
      table.foreign('sender_id').references('id').inTable('admins');
      table.integer('project_id').unsigned().notNullable();
      table.foreign('project_id').references('id').inTable('projects');
      table.timestamps(false, true);
    })
    .createTable('plans', (table) => {
      table.increments('id');
      table.string('name', 255).notNullable();
      table.string('stripe_id').notNullable().unique();
      table.integer('requests').notNullable();
      table.integer('storage').notNullable();
      table.integer('seats').notNullable();
      table.integer('roles').notNullable();
      table.integer('transactional_emails').notNullable();
      table.boolean('active').notNullable();
      table.boolean('overages').notNullable();
      table.timestamps(false, true);
    })
    .createTable('media_types', (table) => {
      table.increments('id').primary();
      table.string('name', 255).notNullable();
      table.string('mimetype', 255).notNullable().unique();
    })
    .then(() => {
      return knex('media_types').insert(mediaTypesList);
    });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema
    .dropTable('project_admins')
    .dropTable('projects')
    .dropTable('admins')
    .dropTable('reset_passwords')
    .dropTable('verification_codes')
    .dropTable('media')
    .dropTable('logos')
    .dropTable('api_keys')
    .dropTable('invites')
    .dropTable('plans')
    .dropTable('media_types');
}
