import { Test, TestingModule } from '@nestjs/testing';
import { ModelsService } from './models.service';
import { ModelsRepository } from './models.repository';
import { DatabaseService } from 'src/database/database.service';
import { ConfigService } from '@nestjs/config';
import { getConnection } from 'test/connection';
import { seedData as data } from 'seeds/test_seed';
import { NotFoundException } from '@nestjs/common';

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

  describe('findAll', () => {
    it('should return an empty array', async () => {
      const models = await service.findAll(getConnection(), data.projects.empty.project);

      expect(models).toEqual([]);
    });

    it('should return all models', async () => {
      const models = await service.findAll(getConnection(), data.projects.test.project);

      expect(models).toEqual(data.projects.test.models);
    });
  });

  describe('findOne', () => {
    it('should return a model without fields', async () => {
      const model = await service.findOne(getConnection(), data.projects.test.project, 'test_model_1');

      expect(model).toEqual({ ...data.projects.test.models[0], fields: [] });
    });

    it('should return a model with fields', async () => {
      const model = await service.findOne(getConnection(), data.projects.test.project, 'test_model_2');

      expect(model).toEqual({
        ...data.projects.test.models[1],
        fields: [
          {
            id: 2,
            logical_name: 'Relation',
            physical_name: 'relation',
            description: 'Relation field',
            type: 7,
            required: true,
            placeholder: null,
            model_id: 2,
            multiple_values: false,
            relation: {
              id: 3,
              physical_name: 'relation_label',
              relation_label_field_id: 3,
              relation_model_id: 3,
              relation_type: '1xN',
            },
          },
          {
            id: 1,
            logical_name: 'Text',
            physical_name: 'text',
            description: 'Text field',
            type: 0,
            required: true,
            placeholder: 'Text placeholder',
            model_id: 2,
            multiple_values: false,
          },
        ],
      });
    });

    it('should throw not found exception', async () => {
      await expect(service.findOne(getConnection(), data.projects.test.project, 'not found')).rejects.toThrow(
        new NotFoundException(['Model not found']),
      );
    });
  });
});
