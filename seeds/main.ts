import { Knex } from 'knex';

export async function seed(knex: Knex): Promise<void> {
  // Deletes ALL existing entries
  await knex('plans').del();

  // Inserts seed entries
  await knex('plans').insert([
    {
      id: 1,
      name: 'Free',
      stripe_id: 'free',
      requests: 100_000,
      storage: 512,
      seats: 1,
      roles: 1,
      transactional_emails: 100,
      active: true,
      overages: false,
    },
    {
      id: 2,
      name: 'Basic',
      stripe_id: 'aaa',
      requests: 250_000,
      storage: 1_024,
      seats: 3,
      roles: 3,
      transactional_emails: 500,
      active: false,
      overages: true,
    },
    {
      id: 3,
      name: 'Professional',
      stripe_id: 'bbb',
      requests: 1_000_000,
      storage: 5_120,
      seats: 5,
      roles: 3,
      transactional_emails: 1000,
      active: false,
      overages: true,
    },
    {
      id: 4,
      name: 'Premium',
      stripe_id: 'ccc',
      requests: 10_000_000,
      storage: 25_600,
      seats: 10,
      roles: 3,
      transactional_emails: 5000,
      active: false,
      overages: true,
    },
  ]);

  await knex('entity_types').del();

  await knex('entity_types').insert([
    { id: 1, name: 'models' },
    { id: 2, name: 'pages' },
  ]);
}
