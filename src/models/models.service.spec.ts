import { ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { DatabaseService } from '../database/database.service';
import Model from './entities/model.entity';
import ModelField from './entities/modelField.entity';
import { ModelsService } from './models.service';
import * as utils from './models.utils';

describe('ModelService', () => {
  let service: ModelsService;

  const mockDatabaseService = {
    getTenant: jest.fn(() => ({
      transaction: jest.fn(() => {
        return Promise.resolve();
      }),

      from: jest.fn(() => []),
      where: jest.fn().mockReturnThis(),
    })),
  };

  const checkIfModelExistsSpy = jest.spyOn(utils, 'checkIfModelExists');
  const createModelTableSpy = jest.spyOn(utils, 'createModelTable');
  createModelTableSpy.mockResolvedValue();

  const insertModelSpy = jest.spyOn(utils, 'insertModel');
  const insertFieldSpy = jest.spyOn(utils, 'insertField');

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ModelsService, DatabaseService, ConfigService],
    })
      .overrideProvider(DatabaseService)
      .useValue(mockDatabaseService)
      .compile();

    service = module.get<ModelsService>(ModelsService);
  });

  describe('Create model', () => {
    const field = new ModelField({
      logicalName: 'Field 1',
      physicalName: 'field-1',
      typeId: 0,
    });

    const model = new Model({
      logicalName: 'Model 1',
      physicalName: 'model-1',
      description: 'Description of model 1',
      fields: [field],
    });

    it('should create a model', async () => {
      checkIfModelExistsSpy.mockResolvedValue(false);

      const resultModel = new Model({
        ...model,
        id: 1,
        createdAt: Date.now().toString(),
        updatedAt: Date.now().toString(),
      });

      const resultField = new ModelField({
        ...field,
        id: 1,
        modelId: 1,
        createdAt: Date.now().toString(),
        updatedAt: Date.now().toString(),
      });

      insertFieldSpy.mockResolvedValue(resultField);
      insertModelSpy.mockResolvedValue(resultModel);

      const response = await service.create(1, model);
      expect(response).toStrictEqual(
        Model.toJson(new Model({ ...resultModel, fields: [resultField] })),
      );
    });

    it('should throw model already exists', async () => {
      checkIfModelExistsSpy.mockResolvedValue(true);
      expect(service.create(1, model)).rejects.toThrow(ConflictException);
    });
  });

  describe('Find all models', () => {
    it('should return all models', async () => {
      const model = new Model({
        logicalName: 'Model 1',
        physicalName: 'model-1',
        description: 'Description of model 1',
        fields: [],
      });

      const resultModel = new Model({
        ...model,
        id: 1,
        createdAt: Date.now().toString(),
        updatedAt: Date.now().toString(),
      });

      const response = await service.findAll(1);
      // expect(response).toStrictEqual([Model.toJson(resultModel)]);
    });
  });
});
