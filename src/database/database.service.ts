import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import knex, { Knex } from 'knex';
import constants from 'src/constants';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private _connection: Knex;

  constructor(private readonly configService: ConfigService) {}

  get connection(): Knex {
    return this._connection;
  }

  /**
   * Start the connection with main database.
   */
  onModuleInit() {
    this._connection = knex({
      client: 'pg',
      connection: {
        host: this.configService.get<string>('database.host'),
        user: this.configService.get<string>('database.user'),
        password: this.configService.get<string>('database.password'),
        database: this.configService.get<string>('database.name'),
        ssl: this.configService.get<boolean>('database.ssl'),
      },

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
