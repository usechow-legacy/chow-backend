import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { AbilityFactory } from 'src/ability/ability.factory';
import { DatabaseService } from '../database/database.service';
import { ModelType } from './entities/model.entity';
import { ModelsController } from './models.controller';
import { ModelsService } from './models.service';

describe('ModelController', () => {
  let controller: ModelsController;

  const mockModelsService = {
    create: jest.fn((_, model: ModelType) => {
      const model_id = Date.now();

      return {
        id: model_id,
        physical_name: model.physicalName,
        logical_name: model.logicalName,
        description: model.description,
        created_at: new Date(),
        updated_at: new Date(),
        fields: [
          {
            id: Date.now(),
            logical_name: model.fields[0].logicalName,
            physical_name: model.fields[0].physicalName,
            type_id: model.fields[0].typeId,
            model_id: model_id,
            created_at: new Date(),
            updated_at: new Date(),
          },
          {
            id: Date.now(),
            logical_name: model.fields[1].logicalName,
            physical_name: model.fields[1].physicalName,
            type_id: model.fields[1].typeId,
            model_id: model_id,
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
      };
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ModelsController],
      providers: [
        ModelsService,
        DatabaseService,
        ConfigService,
        AbilityFactory,
      ],
    })
      .overrideProvider(ModelsService)
      .useValue(mockModelsService)
      .compile();

    controller = module.get<ModelsController>(ModelsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // it('should create a new model', () => {
  //   expect(
  //     controller.create(
  //       {},
  //       {
  //         physical_name: 'test-model',
  //         logical_name: 'Test model',
  //         description: 'Test Model',
  //         fields: [
  //           { physical_name: 'field-1', logical_name: 'Field 1', type_id: 0 },
  //           { physical_name: 'field-2', logical_name: 'Field 2', type_id: 1 },
  //         ],
  //       },
  //     ),
  //   ).toEqual({
  //     id: expect.any(Number),
  //     physical_name: 'test-model',
  //     logical_name: 'Test model',
  //     description: 'Test Model',
  //     created_at: expect.any(Date),
  //     updated_at: expect.any(Date),
  //     fields: [
  //       {
  //         id: expect.any(Number),
  //         physical_name: 'field-1',
  //         logical_name: 'Field 1',
  //         model_id: expect.any(Number),
  //         type_id: 0,
  //         created_at: expect.any(Date),
  //         updated_at: expect.any(Date),
  //       },
  //       {
  //         id: expect.any(Number),
  //         physical_name: 'field-2',
  //         logical_name: 'Field 2',
  //         model_id: expect.any(Number),
  //         type_id: 1,
  //         created_at: expect.any(Date),
  //         updated_at: expect.any(Date),
  //       },
  //     ],
  //   });
  // });
});
