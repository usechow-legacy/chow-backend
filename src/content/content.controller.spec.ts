import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { DatabaseService } from '../database/database.service';
import { ContentController } from './content.controller';
import { ContentService } from './content.service';
import { MediaService } from 'src/media/media.service';
import { MetricsService } from 'src/metrics/metrics.service';
import { getLoggerToken } from 'nestjs-pino';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { ModelsModule } from 'src/models/models.module';
import { ModelsService } from 'src/models/models.service';
import { getConnection } from 'test/connection';

describe('ContentController', () => {
  let controller: ContentController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [ModelsModule],
      controllers: [ContentController],
      providers: [
        ContentService,
        ModelsService,
        DatabaseService,
        ConfigService,
        MediaService,
        MetricsService,
        {
          provide: getLoggerToken('ProjectsService'),
          useValue: {},
        },
        { provide: CACHE_MANAGER, useValue: {} },
      ],
    })
      .overrideProvider(DatabaseService)
      .useValue({
        get connection() {
          return getConnection();
        },
      })
      .compile();

    controller = module.get<ContentController>(ContentController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
