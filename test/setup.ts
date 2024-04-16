import knex, { Knex } from 'knex';

export const setup = async () => {
  return knex({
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
};

export const teardown = async ({ connection }: { connection: Knex }) => {
  await connection.destroy();
};

export const clearDatabase = async ({ connection }: { connection: Knex }) => {
  const tableNames = await connection
    .select('table_name')
    .from('information_schema.tables')
    .where('table_schema', 'public');

  await Promise.resolve(
    tableNames.forEach(async ({ table_name }) => {
      await connection.raw(`TRUNCATE TABLE ${table_name} CASCADE`);
    }),
  );
};
