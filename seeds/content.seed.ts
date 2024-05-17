import { Knex } from 'knex';
import { executeMigrationsOnSchema } from '../src/database/migrations.service';
import { FieldTypeEnum } from '../src/constants/fieldTypes';

export const contentSeedData = {
  project: {
    id: 1,
    logical_name: 'Content test',
    physical_name: 'content_test',
    logo_id: 1,
    active: true,
    stripe_customer_id: 'content_test',
  },
  sections: [
    {
      id: 1,
      logical_name: 'Test section 1',
      physical_name: 'test_section_1',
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
      section_id: 1,
    },
    {
      id: 3,
      logical_name: 'Test model 3',
      physical_name: 'test_model_3',
      description: 'Test description',
      section_id: 1,
    },
    {
      id: 4,
      logical_name: 'Test model empty',
      physical_name: 'test_model_empty',
      description: 'Test description empty',
      section_id: 1,
    },
  ],
  fields: [
    {
      id: 1,
      logical_name: 'Text',
      physical_name: 'text',
      description: 'Text field',
      type: FieldTypeEnum.TEXT,
      model_id: 1,
      required: true,
      multiple_values: false,
      placeholder: 'Text placeholder',
    },
    {
      id: 2,
      logical_name: 'Number',
      physical_name: 'number',
      description: 'number field',
      type: FieldTypeEnum.NUMBER,
      model_id: 1,
      required: true,
      multiple_values: false,
      placeholder: 'Number placeholder',
    },
    {
      id: 3,
      logical_name: 'Optional',
      physical_name: 'optional',
      description: 'Optional field',
      type: FieldTypeEnum.TEXT,
      model_id: 1,
      required: false,
      multiple_values: false,
      placeholder: 'Optional placeholder',
    },
    {
      id: 4,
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
      id: 5,
      logical_name: 'Single Media',
      physical_name: 'single_media',
      description: 'Single Media field',
      type: FieldTypeEnum.MEDIA,
      model_id: 2,
      required: true,
      multiple_values: false,
      placeholder: 'Single Media placeholder',
    },
    {
      id: 6,
      logical_name: 'Multiple Media',
      physical_name: 'multiple_media',
      description: 'Multiple Media field',
      type: FieldTypeEnum.MEDIA,
      model_id: 2,
      required: true,
      multiple_values: true,
      placeholder: 'Multiple Media placeholder',
    },
    {
      id: 9,
      logical_name: 'Empty Media',
      physical_name: 'empty_media',
      description: 'Empty Media field',
      type: FieldTypeEnum.MEDIA,
      model_id: 2,
      required: false,
      multiple_values: false,
      placeholder: 'Empty Media placeholder',
    },
    {
      id: 7,
      logical_name: 'Relation 1xN',
      physical_name: 'relation_1xn',
      description: 'Relation 1xN field',
      type: FieldTypeEnum.RELATION,
      model_id: 2,
      required: true,
      multiple_values: false,
      placeholder: 'Relation 1xN placeholder',
    },
    {
      id: 10,
      logical_name: 'Relation NxN',
      physical_name: 'relation_nxn',
      description: 'Relation NxN field',
      type: FieldTypeEnum.RELATION,
      model_id: 2,
      required: true,
      multiple_values: false,
      placeholder: 'Relation NxN placeholder',
    },
    {
      id: 8,
      logical_name: 'Text',
      physical_name: 'text',
      description: 'Text field',
      type: FieldTypeEnum.TEXT,
      model_id: 3,
      required: true,
      multiple_values: false,
      placeholder: 'Text placeholder',
    },
  ],
  data: {
    media: [
      {
        id: 1,
        name: 'media_name',
        resource_name: 'media_test_1.png',
        description: 'media_description',
        media_type_id: 5,
        size: 26166,
      },
      {
        id: 2,
        name: 'media_name',
        resource_name: 'media_test_2.png',
        description: 'media_description',
        media_type_id: 5,
        size: 26166,
      },
    ],
    relation_definitions: [
      {
        source: 2,
        model: 1,
        field_id: 7,
        relation_type: '1xN',
        relation_for: 'model',
        relation_label_field_id: 1,
      },
      {
        source: 2,
        model: 1,
        field_id: 10,
        relation_type: 'NxN',
        relation_for: 'model',
        relation_label_field_id: 1,
      },
    ],
    test_model_1: [
      { id: 1, text: 'banana pineapple', number: 73, optional: null },
      { id: 2, text: 'strawberry kiwi', number: 42, optional: null },
      { id: 3, text: 'apple blueberry', number: 88, optional: null },
      { id: 4, text: 'grape watermelon', number: 15, optional: null },
      { id: 5, text: 'orange apple', number: 59, optional: null },
      { id: 6, text: 'banana peach', number: 35, optional: null },
      { id: 7, text: 'kiwi strawberry', number: 49, optional: null },
      { id: 8, text: 'pineapple orange', number: 77, optional: null },
      { id: 9, text: 'blueberry grape', number: 63, optional: null },
      { id: 10, text: 'watermelon pineapple', number: 70, optional: null },
      { id: 11, text: 'apple kiwi', number: 50, optional: null },
      { id: 12, text: 'banana orange', number: 32, optional: null },
      {
        id: 13,
        text: 'peach blueberry',
        number: 66,
        optional: 'banana',
      },
      { id: 14, text: 'strawberry watermelon', number: 67, optional: null },
      { id: 15, text: 'grape peach', number: 86, optional: null },
      { id: 16, text: 'orange blueberry', number: 47, optional: null },
      { id: 17, text: 'kiwi grape', number: 83, optional: null },
      { id: 18, text: 'pineapple strawberry', number: 51, optional: null },
      { id: 19, text: 'blueberry watermelon', number: 19, optional: null },
      { id: 20, text: 'apple banana', number: 92, optional: null },
      {
        id: 21,
        text: 'orange peach',
        number: 28,
        optional: 'strawberry',
      },
      { id: 22, text: 'strawberry pineapple', number: 30, optional: null },
      { id: 23, text: 'banana grape', number: 24, optional: null },
      { id: 24, text: 'watermelon kiwi', number: 84, optional: null },
      { id: 25, text: 'peach orange', number: 81, optional: null },
    ],
    test_model_2: [{ text: 'banana pineapple', single_media: [1], multiple_media: [1, 2] }],
    test_model_3: [{ text: 'banana pineapple' }],
    relations: [
      {
        id: 1,
        id_1: 1, // riga che inserisco
        id_2: 2, // riga dell'altra tabella
        relation_definition_id: 1,
      },
      {
        id: 2,
        id_1: 1, // riga che inserisco
        id_2: 3, // riga dell'altra tabella
        relation_definition_id: 2,
      },
    ],
  },
};

export async function seed(knex: Knex): Promise<void> {
  await knex.raw(`DROP SCHEMA IF EXISTS ${contentSeedData.project.physical_name} cascade`);

  await knex.raw(`CREATE SCHEMA IF NOT EXISTS ${contentSeedData.project.physical_name}`);
  await executeMigrationsOnSchema(knex, contentSeedData.project.physical_name);

  await knex.withSchema(contentSeedData.project.physical_name).table('sections').del();
  await knex.withSchema(contentSeedData.project.physical_name).table('sections').insert(contentSeedData.sections);

  await knex.withSchema(contentSeedData.project.physical_name).table('models').del();
  await knex.withSchema(contentSeedData.project.physical_name).table('models').insert(contentSeedData.models);
  await Promise.all(
    contentSeedData.models.map(async (model) => {
      return knex.schema
        .withSchema(contentSeedData.project.physical_name)
        .createTable(`m_${model.physical_name}`, (table) => {
          table.increments('id');
          table.timestamps(false, true);
        });
    }),
  );

  await knex.withSchema(contentSeedData.project.physical_name).table('model_fields').del();
  await knex.withSchema(contentSeedData.project.physical_name).table('model_fields').insert(contentSeedData.fields);
  await Promise.all(
    contentSeedData.fields.map(async (field) => {
      return knex.schema
        .withSchema(contentSeedData.project.physical_name)
        .alterTable(
          `m_${contentSeedData.models.find((m) => m.id === field.model_id)!.physical_name}`,
          async (table) => {
            switch (field.type) {
              case FieldTypeEnum.TEXT:
                field.required ? table.string(field.physical_name).notNullable() : table.string(field.physical_name);
                break;
              case FieldTypeEnum.NUMBER:
                field.required ? table.integer(field.physical_name).notNullable() : table.integer(field.physical_name);
                break;
              case FieldTypeEnum.MEDIA:
                table.specificType(field.physical_name, 'INTEGER[]');
                break;
              case FieldTypeEnum.RELATION:
                await knex
                  .withSchema(contentSeedData.project.physical_name)
                  .table('relation_definitions')
                  .insert(contentSeedData.data.relation_definitions[field.id === 7 ? 0 : 1]);
                break;
              default:
                break;
            }
          },
        );
    }),
  );

  await knex.withSchema(contentSeedData.project.physical_name).table('media').del();
  await knex.withSchema(contentSeedData.project.physical_name).table('media').insert(contentSeedData.data.media);

  await knex.withSchema(contentSeedData.project.physical_name).table('m_test_model_1').del();
  await knex
    .withSchema(contentSeedData.project.physical_name)
    .table('m_test_model_1')
    .insert(contentSeedData.data.test_model_1);

  await knex.withSchema(contentSeedData.project.physical_name).table('m_test_model_2').del();
  await knex
    .withSchema(contentSeedData.project.physical_name)
    .table('m_test_model_2')
    .insert(contentSeedData.data.test_model_2);

  await knex.withSchema(contentSeedData.project.physical_name).table('m_test_model_3').del();
  await knex
    .withSchema(contentSeedData.project.physical_name)
    .table('m_test_model_3')
    .insert(contentSeedData.data.test_model_3);

  await knex.withSchema(contentSeedData.project.physical_name).table('relations').del();
  await knex
    .withSchema(contentSeedData.project.physical_name)
    .table('relations')
    .insert(contentSeedData.data.relations);
}
