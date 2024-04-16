import { Knex } from 'knex';
import { getConnection } from './connection';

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

export default async () => {
  getConnection();
};
