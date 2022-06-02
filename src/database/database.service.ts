import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const fs = require('fs');
import { ConfigService } from '@nestjs/config';
import knex, { Knex } from 'knex';
import { isEqual } from 'lodash';
import constants from 'src/constants';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private _connection: Knex;

  constructor(private readonly configService: ConfigService) {}

  get connection(): Knex {
    return this._connection;
  }

  getConfig = (): any => {
    const connectionConfig = {};

    connectionConfig['host'] = this.configService.get<string>('database.host');
    connectionConfig['user'] = this.configService.get<string>('database.user');
    connectionConfig['password'] =
      this.configService.get<string>('database.password');
    connectionConfig['database'] =
      this.configService.get<string>('database.name');

    if (isEqual(this.configService.get<string>('env'), 'production')) {
      connectionConfig['ssl'] = {
        ca: this.configService.get<string>('database.certificate'),
      };
    }

    return connectionConfig;
  };

  /**
   * Start the connection with main database.
   */
  onModuleInit() {
    this._connection = knex({
      client: 'pg',
      connection: this.getConfig(),

      pool: { min: 0, max: 7 },
    });
  }

  /**
   * Ends the connection with main database.
   */
  onModuleDestroy() {
    this._connection.destroy();
  }

  /**
   * Creates a project database.
   *
   * @param databaseName Database name
   */
  async createProjectDatabase(databaseName: string) {
    await this._connection.raw(
      `CREATE DATABASE "${databaseName}" TEMPLATE ${constants.database.template}`,
    );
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
