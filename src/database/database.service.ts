import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import knex, { Knex } from 'knex';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private _connection: Knex;

  constructor(private readonly configService: ConfigService) {}

  get connection(): Knex {
    return this._connection;
  }

  onModuleInit() {
    console.log({ envs: process.env.PGDATABASE });
    console.log({ config: JSON.stringify(this.configService) });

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
}
