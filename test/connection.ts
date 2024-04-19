import knex, { Knex } from 'knex';

let connection: Knex;

const getConnection = () => {
  if (!connection) {
    connection = knex({
      client: 'pg',
      connection: {
        host: 'localhost',
        user: 'postgres',
        password: 'postgres',
        database: 'test',
      },
      pool: { min: 0, max: 7 },
      migrations: {
        extension: 'ts',
      },
    });
  }

  return connection;
};

export { getConnection };
