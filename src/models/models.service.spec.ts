import { Test, TestingModule } from '@nestjs/testing';
import { ModelsService } from './models.service';
import { ModelsRepository } from './models.repository';
import { DatabaseService } from 'src/database/database.service';
import { ConfigService } from '@nestjs/config';
import { clearDatabase, setup, teardown } from 'test/setup';
import { Knex } from 'knex';

describe('ModelService', () => {
  let module: TestingModule;
  let service: ModelsService;
  let connection: Knex;

  beforeAll(async () => {
    connection = await setup();
  });

  afterAll(async () => {
    await teardown({ connection });
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ModelsService, DatabaseService, ConfigService, ModelsRepository],
    })
      .overrideProvider(DatabaseService)
      .useValue({
        get connection() {
          return connection;
        },
      })
      .compile();

    service = module.get<ModelsService>(ModelsService);
  });

  afterEach(async () => {
    await module.close();
    await clearDatabase({ connection });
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
