import { Test, TestingModule } from '@nestjs/testing';
import { ModelsService } from './models.service';
import { ModelsRepository } from './models.repository';
import { DatabaseService } from 'src/database/database.service';
import { ConfigService } from '@nestjs/config';
import { getConnection } from 'test/connection';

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

  // it('should get all models', async () => {
  // jest.spyOn(repository, 'getAll').mockImplementation(({}) => [1, 2, 3] as any);

  // const models = await service.findAll(connection, {} as any);

  // expect(models).toEqual([1, 2, 3]);
  // });
});
