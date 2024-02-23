import * as path from 'path';
import { promises } from 'fs';
import { Knex } from 'knex';

interface Migrations {
  [key: string]: (schemaName: string) => Knex.Migration;
}

export class SchemaMigrationSource {
  private schemaName: string;
  private migrations: Migrations;
  // Must return a Promise containing a list of migrations.
  // Migrations can be whatever you want,
  // they will be passed as arguments to getMigrationName
  // and getMigration
  constructor(schemaName: string, migrations: Migrations) {
    this.schemaName = schemaName;
    this.migrations = migrations;
  }

  getMigrations() {
    return Promise.resolve(Object.keys(this.migrations).sort());
  }

  getMigrationName(migration: string) {
    return migration;
  }

  getMigration(migration: string) {
    return Promise.resolve(this.migrations[migration](this.schemaName));
  }
}

export const executeMigrationsOnSchema = async (
  connection: Knex,
  schemaName: string,
) => {
  try {
    await connection.raw(`CREATE SCHEMA IF NOT EXISTS ${schemaName}`);

    const directory = path.join(__dirname, '..', '..', 'migrations_projects');
    let fileNames: string[];

    try {
      fileNames = await promises.readdir(directory);
      fileNames = fileNames.filter((filename) => filename.endsWith('.js'));
    } catch {
      return `Could not read directory "${directory}"`;
    }
    const migrations: Migrations = {};

    for (const filename of fileNames) {
      const filePath = `${directory}/${filename}`;

      await import(filePath).then((migration) => {
        migrations[filename] = migration.default;
      });
    }

    await connection.migrate.latest({
      schemaName,
      migrationSource: new SchemaMigrationSource(schemaName, migrations),
    });
    return true;
  } catch (error) {
    console.log(error);
    return false;
  }
};
