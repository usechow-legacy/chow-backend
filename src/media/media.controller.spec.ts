import { Test, TestingModule } from '@nestjs/testing';
import { MediaController } from './media.controller';
import { DatabaseService } from 'src/database/database.service';
import { ConfigService } from '@nestjs/config';
import { MetricsService } from 'src/metrics/metrics.service';
import { getLoggerToken } from 'nestjs-pino';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { MediaService } from './media.service';

describe('MediaController', () => {
  let controller: MediaController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MediaController],
      providers: [
        MediaService,
        DatabaseService,
        ConfigService,
        MetricsService,
        {
          provide: getLoggerToken('ProjectsService'),
          useValue: {},
        },
        { provide: CACHE_MANAGER, useValue: {} },
      ],
    }).compile();

    controller = module.get<MediaController>(MediaController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
