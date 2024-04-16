import { getConnection } from './connection';

afterAll(async () => {
  await getConnection().destroy();
});
