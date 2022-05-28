import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import knex, { Knex } from 'knex';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pgtools = require('pgtools');

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private _connection: Knex;

  constructor(private readonly configService: ConfigService) {}

  get connection(): Knex {
    return this._connection;
  }

  onModuleInit() {
    // APRO LA CONNESSIONE COL DATABASE
    this._connection = knex({
      client: 'pg',
      connection: {
        host: this.configService.get<string>('database.host'),
        user: this.configService.get<string>('database.user'),
        password: this.configService.get<string>('database.password'),
        database: this.configService.get<string>('database.name'),
      },
      pool: { min: 0, max: 7 },
    });
  }

  onModuleDestroy() {
    // CHIUDO LA CONNESSIONE COL DATABASE
    this._connection.destroy();
  }

  async createProjectDatabase(databaseName: string) {
    await pgtools.createdb(
      {
        user: this.configService.get<string>('database.user'),
        password: this.configService.get<string>('database.password'),
        port: this.configService.get<number>('database.port'),
        host: this.configService.get<string>('database.host'),
      },
      databaseName,
    );
  }
}
