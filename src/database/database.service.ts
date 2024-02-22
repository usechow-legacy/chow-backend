import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { promises } from 'fs';
import knex, { Knex } from 'knex';
import { isEqual } from 'lodash';
import * as path from 'path';
import constants from 'src/constants';
import { Project } from 'src/projects/entities/project.entity';
import { SchemaMigrationSource } from './migrations.service';

interface Migrations {
  [migrationName: string]: (schemaName: string) => Knex.Migration;
}

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private _connection: Knex;
  private _tenants = new Map<number, Knex>();

  constructor(private readonly configService: ConfigService) {}

  get connection(): Knex {
    return this._connection;
  }

  getTenant(id: number): Knex {
    return this._tenants.get(id);
  }

  /**
   * Start the connection with main and tenants databases.
   */
  async onModuleInit() {
    this._connection = knex({
      client: 'pg',
      connection: this._getMainConfig(),

      pool: { min: 0, max: 7 },
    });

    this.logger.log('Connected to database!');

    // const projects: Project[] = await this._connection(
    //   constants.database.tables.main.projects,
    // ).select('*');

    // projects.forEach(async (project) => {
    //   const connection = knex({
    //     client: 'pg',
    //     connection: this._getTenantConfig(project.key),
    //   });

    //   await connection.migrate.latest({
    //     extension: 'js',
    //     loadExtensions: ['.js'],
    //     directory:
    //       process.env.NODE_ENV === 'development'
    //         ? './migrations_projects'
    //         : './dist/migrations_projects',
    //   });

    //   this._tenants.set(project.id, connection);
    // });
  }

  /**
   * Ends the connection with main database.
   */
  onModuleDestroy() {
    this._connection.destroy();
    this._tenants.forEach((tenant) => tenant.destroy());
    this._tenants.clear();
  }

  /**
   * Creates a project database.
   *
   * @param databaseName Database name
   */
  async createProjectSchema(schemaName: string) {
    await this._connection.raw(`CREATE SCHEMA IF NOT EXISTS ${schemaName}`);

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

    await this._connection.migrate.latest({
      schemaName,
      migrationSource: new SchemaMigrationSource(schemaName, migrations),
    });
  }

  /**
   * Drops a project database.
   *
   * @param databaseName Database name
   */
  async removeProjectDatabase(id: number) {
    const [project] = await this.connection<Project>(
      constants.database.tables.main.projects,
    ).where({ id });

    if (!project) return false;

    try {
      this.getTenant(id).destroy();
      this._tenants.delete(id);
      await this._connection.raw(`DROP DATABASE "${project.key}"`);
    } catch (err) {
      return false;
    }
    return true;
  }

  /**
   * Returns the main database configuration.
   *
   * @returns Database configuration for main database.
   */
  _getMainConfig = (): any => {
    const connectionConfig = {};

    console.log(
      `Try to connect to database: ${this.configService.get<string>(
        'database.host',
      )}`,
    );

    connectionConfig['host'] = this.configService.get<string>('database.host');
    connectionConfig['user'] = this.configService.get<string>('database.user');
    connectionConfig['password'] =
      this.configService.get<string>('database.password');
    connectionConfig['database'] =
      this.configService.get<string>('database.name');

    if (
      isEqual(this.configService.get<string>('env'), 'production') ||
      isEqual(this.configService.get<string>('env'), 'staging')
    ) {
      connectionConfig['ssl'] = {
        ca: this.configService.get<string>('database.certificate'),
      };
    }

    return connectionConfig;
  };

  /**
   * Returns the tenant connection config.
   *
   * @param databaseName Tenant database name.
   * @returns Tenant database configuration.
   */
  _getTenantConfig = (databaseName: string): any => {
    const connectionConfig = {};

    connectionConfig['host'] = this.configService.get<string>('database.host');
    connectionConfig['user'] = this.configService.get<string>('database.user');
    connectionConfig['password'] =
      this.configService.get<string>('database.password');
    connectionConfig['database'] = databaseName;

    if (
      isEqual(this.configService.get<string>('env'), 'production') ||
      isEqual(this.configService.get<string>('env'), 'staging')
    ) {
      connectionConfig['ssl'] = {
        ca: this.configService.get<string>('database.certificate'),
      };
    }

    return connectionConfig;
  };
}
