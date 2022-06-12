import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import knex, { Knex } from 'knex';
import { isEqual } from 'lodash';
import { Project } from 'src/projects/entities/project.entity';

interface TenantConnection {
  id: number;
  databaseName: string;
  connection: Knex;
}

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private _connection: Knex;
  private _tenants: TenantConnection[];

  constructor(private readonly configService: ConfigService) {}

  get connection(): Knex {
    return this._connection;
  }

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

    this._tenants = projects.map((project) => {
      const connection = knex({
        client: 'pg',
        connection: this._getTenantConfig(project.database_name),
      });

      return {
        id: project.id,
        databaseName: project.database_name,
        connection: connection,
      };
    });
  }

  /**
   * Ends the connection with main database.
   */
  onModuleDestroy() {
    this._connection.destroy();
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
  }

  /**
   * Drops a project database.
   *
   * @param databaseName Database name
   */
  async removeProjectDatabase(databaseName: string) {
    await this._connection.raw(`DROP DATABASE "${databaseName}"`);
  }
}
