import { Knex } from 'knex';
import * as path from 'path';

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
