import { Test, TestingModule } from '@nestjs/testing';
import { SectionsService } from './sections.service';
import { SectionsRepository } from './sections.repository';
import { DatabaseService } from 'src/database/database.service';
import { ConfigService } from '@nestjs/config';
import { getLoggerToken } from 'nestjs-pino';

describe('SectionsService', () => {
  let repository: SectionsRepository;
  let service: SectionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DatabaseService,
        ConfigService,
        SectionsService,
        SectionsRepository,
        {
          provide: getLoggerToken(SectionsRepository.name),
          useValue: {},
        },
      ],
    }).compile();

    repository = module.get<SectionsRepository>(SectionsRepository);
    service = module.get<SectionsService>(SectionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all sections', async () => {
      const result = [
        {
          id: 1,
          logical_name: 'Main',
          physical_name: 'main',
          created_at: '2024-07-22T11:35:26.619Z',
          updated_at: '2024-07-22T11:35:26.619Z',
          section_for: 'model',
        },
      ];
      jest.spyOn(repository, 'findAll').mockImplementation(() => result as any);

      expect(await service.findAll('')).toBe(result);
    });
  });
});
