import { Knex } from 'knex';
import { executeMigrationsOnSchema } from '../src/database/migrations.service';
import { FieldTypeEnum } from '../src/constants/fieldTypes';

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
        {
          id: 4,
          logical_name: 'Test section 4',
          physical_name: 'test_section_4',
          section_for: 'page',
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
          type: FieldTypeEnum.TEXT,
          model_id: 2,
          required: true,
          multiple_values: false,
          placeholder: 'Text placeholder',
        },
        {
          id: 2,
          logical_name: 'Relation',
          physical_name: 'relation',
          description: 'Relation field',
          type: FieldTypeEnum.RELATION,
          model_id: 2,
          required: true,
          multiple_values: false,
        },
        {
          id: 3,
          logical_name: 'Relation label',
          physical_name: 'relation_label',
          description: 'Relation label field',
          type: FieldTypeEnum.TEXT,
          model_id: 3,
          required: true,
          multiple_values: false,
          placeholder: 'Relation label placeholder',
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
  await knex.raw(`DROP SCHEMA IF EXISTS ${seedData.projects.test.project.physical_name} cascade`);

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
    .insert(
      seedData.projects.test.models.map((model) => {
        delete model.id;
        return model;
      }),
    );

  await knex.withSchema(seedData.projects.test.project.physical_name).table('model_fields').del();
  await knex
    .withSchema(seedData.projects.test.project.physical_name)
    .table('model_fields')
    .insert(seedData.projects.test.fields);

  await knex.withSchema(seedData.projects.test.project.physical_name).table('relation_definitions').del();
  await knex
    .withSchema(seedData.projects.test.project.physical_name)
    .table('relation_definitions')
    .insert([
      {
        id: 1,
        source: 2,
        model: 3,
        field_id: 2,
        relation_type: '1xN',
        relation_for: 'model',
        relation_label_field_id: 3,
      },
    ]);
}
