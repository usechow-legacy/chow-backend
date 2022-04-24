import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private _pool: Pool;

  get pool(): Pool {
    return this._pool;
  }

  onModuleInit() {
    // APRO LA CONNESSIONE COL DATABASE
    this._pool = new Pool();
  }

  onModuleDestroy() {
    // CHIUDO LA CONNESSIONE COL DATABASE
    this._pool.end();
  }
}
