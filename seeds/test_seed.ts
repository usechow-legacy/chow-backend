import { Knex } from 'knex';
import { executeMigrationsOnSchema } from '../src/database/migrations.service';

export const seedData = {
  projects: {
    test: {
      project: {
        id: 1,
        logical_name: 'Test Project',
        physical_name: 'test_project',
        logo_id: 1,
        active: true,
        stripe_customer_id: 'test',
      },
      sections: [
        {
          id: 1,
          logical_name: 'Test section 1',
          physical_name: 'test_section_1',
          section_for: 'model',
        },
        {
          id: 2,
          logical_name: 'Test section 2',
          physical_name: 'test_section_2',
          section_for: 'model',
        },
        {
          id: 3,
          logical_name: 'Test section 3',
          physical_name: 'test_section_3',
          section_for: 'model',
        },
      ],
      models: [
        {
          id: 1,
          logical_name: 'Test model 1',
          physical_name: 'test_model_1',
          description: 'Test description',
          section_id: 1,
        },
        {
          id: 2,
          logical_name: 'Test model 2',
          physical_name: 'test_model_2',
          description: 'Test description',
          section_id: 2,
        },
        {
          id: 3,
          logical_name: 'Test model 3',
          physical_name: 'test_model_3',
          description: 'Test description',
          section_id: 3,
        },
      ],
      fields: [
        {
          id: 1,
          logical_name: 'Text',
          physical_name: 'text',
          description: 'Text field',
          type: 0,
          model_id: 2,
          required: true,
          multiple_values: false,
          placeholder: 'Text placeholder',
        },
      ],
    },
    empty: {
      project: {
        id: 2,
        logical_name: 'Empty Project',
        physical_name: 'empty_project',
        logo_id: 1,
        active: true,
        stripe_customer_id: 'empty',
      },
    },
  },
};

export async function seed(knex: Knex): Promise<void> {
  await knex.raw(`CREATE SCHEMA IF NOT EXISTS ${seedData.projects.test.project.physical_name}`);
  await executeMigrationsOnSchema(knex, seedData.projects.test.project.physical_name);

  await knex.raw(`CREATE SCHEMA IF NOT EXISTS ${seedData.projects.empty.project.physical_name}`);
  await executeMigrationsOnSchema(knex, seedData.projects.empty.project.physical_name);

  await knex('projects').del();
  await knex('logos').del();
  await knex('logos').insert([{ id: 1, name: 'test', path: 'test' }]);
  await knex('projects').insert([seedData.projects.test.project, seedData.projects.empty.project]);

  await knex.withSchema(seedData.projects.test.project.physical_name).table('sections').del();
  await knex.withSchema('test_project').table('sections').insert(seedData.projects.test.sections);

  await knex.withSchema(seedData.projects.test.project.physical_name).table('models').del();
  await knex
    .withSchema(seedData.projects.test.project.physical_name)
    .table('models')
    .insert(seedData.projects.test.models);

  await knex.withSchema(seedData.projects.test.project.physical_name).table('model_fields').del();
  await knex
    .withSchema(seedData.projects.test.project.physical_name)
    .table('model_fields')
    .insert(seedData.projects.test.fields);
}
