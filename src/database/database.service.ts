import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import knex, { Knex } from 'knex';
import { isEqual } from 'lodash';
import { Project } from 'src/projects/entities/project.entity';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private _connection: Knex;
  private _tenants = new Map<string, Knex>();

  constructor(private readonly configService: ConfigService) {}

  get connection(): Knex {
    return this._connection;
  }

  getTenant(databaseName: string): Knex {
    return this._tenants.get(databaseName);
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

    const projects: Project[] = await this._connection('projects').select('*');

    projects.forEach((project) => {
      const connection = knex({
        client: 'pg',
        connection: this._getTenantConfig(project.database_name),
      });

      this._tenants.set(project.database_name, connection);
    });
  }

  /**
   * Ends the connection with main database.
   */
  onModuleDestroy() {
    this._connection.destroy();
    this._tenants.forEach((tenant) => tenant.destroy());
  }

  async createInitialTables() {
    // aprire la connessione al database appena creato
    // creare tutte le tabelle di base
  }

  /**
   * Creates a project database.
   *
   * @param databaseName Database name
   */
  async createProjectDatabase(databaseName: string) {
    await this._connection.raw(`CREATE DATABASE "${databaseName}"`);
    this._tenants.set(
      databaseName,
      knex({ client: 'pg', connection: this._getTenantConfig(databaseName) }),
    );
  }

  /**
   * Drops a project database.
   *
   * @param databaseName Database name
   */
  async removeProjectDatabase(databaseName: string) {
    this._tenants.delete(databaseName);
    await this._connection.raw(`DROP DATABASE "${databaseName}"`);
  }

  /**
   * Returns the main database configuration.
   *
   * @returns Database configuration for main database.
   */
  _getMainConfig = (): any => {
    const connectionConfig = {};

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
