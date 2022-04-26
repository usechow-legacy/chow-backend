import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import knex, { Knex } from 'knex';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private _connection: Knex;

  get connection(): Knex {
    return this._connection;
  }

  onModuleInit() {
    // APRO LA CONNESSIONE COL DATABASE
    this._connection = knex({
      client: 'pg',
      connection: {
        host: process.env.POGHOST,
        user: process.env.PGUSER,
        password: process.env.PGPASSWORD,
        database: process.env.PGDATABASE,
      },
      pool: { min: 0, max: 7 },
    });
  }

  onModuleDestroy() {
    // CHIUDO LA CONNESSIONE COL DATABASE
    this._connection.destroy();
  }
}
