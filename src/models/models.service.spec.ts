import { ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { DatabaseService } from '../database/database.service';
import Model from './entities/model.entity';
import { ModelsService } from './models.service';

describe('ModelService', () => {
  let service: ModelsService;

  const mockDatabaseService = {
    getTenant: jest.fn(() =>
      jest.fn(() => ({
        select: jest.fn().mockReturnThis(),
        where: jest.fn(() => []),
      })),
    ),
  };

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
    it('should create a model', () => {
      const model = new Model({
        logicalName: 'Model 1',
        physicalName: 'model-1',
        description: 'Description of model 1',
        fields: [
          {
            logicalName: 'Field 1',
            physicalName: 'field-1',
            typeId: 0,
          },
          {
            logicalName: 'Field 2',
            physicalName: 'field-2',
            typeId: 0,
          },
        ],
      });

      service.create(1, model);
    });

    it('should throw model already exists exception', () => {
      // expect(service.create(1, {})).toThrow('Model already exists');
    });
  });
});
