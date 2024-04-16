import knex, { Knex } from 'knex';

let databaseConnection: Knex;

beforeAll(async () => {
  databaseConnection = knex({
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
});

afterAll(async () => {
  await databaseConnection.destroy();
});

beforeEach(async () => {});

afterEach(async () => {
  const tableNames = await databaseConnection
    .select('table_name')
    .from('information_schema.tables')
    .where('table_schema', 'public');

  await Promise.resolve(
    tableNames.forEach(async ({ table_name }) => {
      await databaseConnection.raw(`TRUNCATE TABLE ${table_name} CASCADE`);
    }),
  );
});

export { databaseConnection };
