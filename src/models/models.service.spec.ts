import { Test, TestingModule } from '@nestjs/testing';
import { ModelsService } from './models.service';
import { ModelsRepository } from './models.repository';
import { DatabaseService } from 'src/database/database.service';
import { ConfigService } from '@nestjs/config';

describe('ModelService', () => {
  let service: ModelsService;
  let repository: ModelsRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ModelsService,
        DatabaseService,
        ConfigService,
        ModelsRepository,
      ],
    }).compile();

    service = module.get<ModelsService>(ModelsService);
    repository = module.get<ModelsRepository>(ModelsRepository);
  });

  it('should get all models', async () => {
    jest
      .spyOn(repository, 'getAll')
      .mockImplementation(({}) => [1, 2, 3] as any);

    const models = await service.findAll({} as any);

    expect(models).toEqual([1, 2, 3]);
  });
});
