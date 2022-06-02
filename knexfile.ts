import type { Knex } from 'knex';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const fs = require('fs');

// Update with your config settings.

const config: { [key: string]: Knex.Config } = {
  development: {
    client: 'pg',
    connection: {
      host: process.env.PGHOST,
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE,
    },
    pool: { min: 0, max: 7 },
    migrations: {
      extension: 'ts',
    },
  },

  staging: {
    client: 'pg',
    connection: {
      host: process.env.PGHOST,
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE,
      ssl: {
        ca: process.env.DB_CERT,
      },
    },
    pool: { min: 0, max: 7 },
    migrations: {
      extension: 'ts',
    },
  },

  production: {
    client: 'pg',
    connection: {
      host: process.env.PGHOST,
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE,
      ssl: {
        ca: process.env.DB_CERT,
      },
    },
    pool: { min: 0, max: 7 },
    migrations: {
      extension: 'ts',
    },
  },
};

module.exports = config;
