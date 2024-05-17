import { Test, TestingModule } from '@nestjs/testing';
import { ModelsService } from './models.service';
import { ModelsRepository } from './models.repository';
import { DatabaseService } from 'src/database/database.service';
import { ConfigService } from '@nestjs/config';
import { getConnection } from 'test/connection';
import { seedData as data } from 'seeds/test_seed';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { FieldTypeEnum } from 'src/constants/fieldTypes';
import { Model } from './entities';

describe('ModelService', () => {
  let service: ModelsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ModelsService, DatabaseService, ConfigService, ModelsRepository],
    })
      .overrideProvider(DatabaseService)
      .useValue({
        get connection() {
          return getConnection();
        },
      })
      .compile();

    service = module.get<ModelsService>(ModelsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // describe('findFieldTypes', () => {
  //   it('should return all field types', () => {
  //     const fieldTypes = service.findFieldTypes();
  //     expect(fieldTypes).toEqual([
  //       {
  //         id: FieldTypeEnum.TEXT,
  //         physicalName: 'TEXT',
  //         logicalName: 'Testo',
  //         jsVarType: 'string',
  //       },
  //       {
  //         id: FieldTypeEnum.FORMATTED_TEXT,
  //         physicalName: 'JSONB',
  //         logicalName: 'Testo formattato',
  //         jsVarType: 'string',
  //       },
  //       {
  //         id: FieldTypeEnum.EMAIL,
  //         physicalName: 'VARCHAR(255)',
  //         logicalName: 'Email',
  //         jsVarType: 'string',
  //       },
  //       {
  //         id: FieldTypeEnum.HIDDEN_TEXT,
  //         physicalName: 'TEXT',
  //         logicalName: 'Testo Nascosto',
  //         jsVarType: 'string',
  //       },
  //       {
  //         id: FieldTypeEnum.NUMBER,
  //         physicalName: 'INTEGER',
  //         logicalName: 'Numero Intero',
  //         jsVarType: 'number',
  //       },
  //       {
  //         id: FieldTypeEnum.DATE,
  //         physicalName: 'DATE',
  //         logicalName: 'Data',
  //         jsVarType: 'string',
  //       },
  //       {
  //         id: FieldTypeEnum.MEDIA,
  //         physicalName: 'INTEGER[]',
  //         logicalName: 'Media',
  //         jsVarType: 'object',
  //       },
  //       {
  //         id: FieldTypeEnum.RELATION,
  //         physicalName: 'INTEGER',
  //         logicalName: 'Relazione',
  //         jsVarType: 'object',
  //       },
  //       {
  //         id: FieldTypeEnum.DECIMAL_NUMBER,
  //         physicalName: 'DECIMAL(128, 64)',
  //         logicalName: 'Numero Decimale',
  //         jsVarType: 'number',
  //       },
  //       {
  //         id: FieldTypeEnum.BOOLEAN,
  //         physicalName: 'BOOLEAN',
  //         logicalName: 'Booleano',
  //         jsVarType: 'boolean',
  //       },
  //     ]);
  //   });
  // });

  // describe('findAll', () => {
  //   it('should return an empty array', async () => {
  //     const models = await service.findAll(getConnection(), data.projects.empty.project);

  //     expect(models).toEqual([]);
  //   });

  //   it('should return all models', async () => {
  //     const models = await service.findAll(getConnection(), data.projects.test.project);

  //     expect(models).toEqual(data.projects.test.models);
  //   });
  // });

  // describe('findOne', () => {
  //   it('should return a model without fields', async () => {
  //     const model = await service.findOne(getConnection(), data.projects.test.project, 'test_model_1');

  //     expect(model).toEqual({ ...data.projects.test.models[0], fields: [] });
  //   });

  //   it('should return a model with fields', async () => {
  //     const model = await service.findOne(getConnection(), data.projects.test.project, 'test_model_2');

  //     expect(model).toEqual({
  //       ...data.projects.test.models[1],
  //       fields: [
  //         {
  //           id: 2,
  //           logical_name: 'Relation',
  //           physical_name: 'relation',
  //           description: 'Relation field',
  //           type: 7,
  //           required: true,
  //           placeholder: null,
  //           model_id: 2,
  //           multiple_values: false,
  //           relation: {
  //             id: 3,
  //             physical_name: 'relation_label',
  //             relation_label_field_id: 3,
  //             relation_model_id: 3,
  //             relation_type: '1xN',
  //           },
  //         },
  //         {
  //           id: 1,
  //           logical_name: 'Text',
  //           physical_name: 'text',
  //           description: 'Text field',
  //           type: 0,
  //           required: true,
  //           placeholder: 'Text placeholder',
  //           model_id: 2,
  //           multiple_values: false,
  //         },
  //       ],
  //     });
  //   });

  //   it('should throw not found exception', async () => {
  //     await expect(service.findOne(getConnection(), data.projects.test.project, 'not found')).rejects.toThrow(
  //       new NotFoundException(['Model not found']),
  //     );
  //   });
  // });

  // describe('create', () => {
  //   const model = {
  //     logical_name: 'New model',
  //     physical_name: 'new_model',
  //     description: 'New description',
  //     section_id: 1,
  //   };

  //   it('should create a new model', async () => {
  //     const newModel = await service.create(
  //       getConnection(),
  //       data.projects.test.project,
  //       Model.fromCreateModelDto(model),
  //     );

  //     expect(newModel).toEqual({ ...model, id: newModel.id });
  //   });

  //   it('should throw conflict exception', async () => {
  //     await expect(
  //       service.create(getConnection(), data.projects.test.project, Model.fromCreateModelDto(model)),
  //     ).rejects.toThrow(new ConflictException(['Model already exists']));
  //   });

  //   it('should throw section not found exception', async () => {
  //     await expect(
  //       service.create(
  //         getConnection(),
  //         data.projects.test.project,
  //         Model.fromCreateModelDto({ ...model, physical_name: 'section_not_found', section_id: 0 }),
  //       ),
  //     ).rejects.toThrow(new NotFoundException(['Section with provided id not found']));
  //   });

  //   it('should throw section not for models exception', async () => {
  //     await expect(
  //       service.create(
  //         getConnection(),
  //         data.projects.test.project,
  //         Model.fromCreateModelDto({ ...model, physical_name: 'section_not_for_model', section_id: 4 }),
  //       ),
  //       // eslint-disable-next-line quotes
  //     ).rejects.toThrow(new BadRequestException(["This section wasn't mean for model!"]));
  //   });
  // });

  // describe('update', () => {
  //   it('should update a model', async () => {
  //     const model = await service.update(getConnection(), data.projects.test.project, 'test_model_1', {
  //       logical_name: 'Updated model',
  //       description: 'Updated description',
  //       section_id: 2,
  //     });

  //     expect(model).toEqual({
  //       id: model.id,
  //       logical_name: 'Updated model',
  //       physical_name: model.physical_name,
  //       description: 'Updated description',
  //       section_id: 2,
  //     });
  //   });
  // });

  // describe('remove', () => {
  //   it('should remove a model', async () => {
  //     await service.create(
  //       getConnection(),
  //       data.projects.test.project,
  //       Model.fromCreateModelDto({
  //         logical_name: 'Remove model test',
  //         physical_name: 'remove_model_test',
  //         description: 'Remove model test description',
  //         section_id: 1,
  //       }),
  //     );

  //     const removed = await service.remove(getConnection(), data.projects.test.project, 'remove_model_test');

  //     expect(removed).toEqual({
  //       description: 'Remove model test description',
  //       id: 5,
  //       logical_name: 'Remove model test',
  //       physical_name: 'remove_model_test',
  //       section_id: 1,
  //     });
  //   });

  //   it('should throw model not found exception', async () => {
  //     await expect(service.remove(getConnection(), data.projects.test.project, 'not_found')).rejects.toThrow(
  //       new NotFoundException(['Model not found']),
  //     );
  //   });
  // });
});
