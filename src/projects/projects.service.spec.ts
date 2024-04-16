import { Test, TestingModule } from '@nestjs/testing';
import { ProjectsService } from './projects.service';
import { DatabaseService } from 'src/database/database.service';
import { PaymentsService } from 'src/payments/payments.service';
import { MediaService } from 'src/media/media.service';
import { MailService } from 'src/mail/mail.service';
import { SettingsService } from 'src/settings/settings.service';
import { ConfigService } from '@nestjs/config';
import { getLoggerToken } from 'nestjs-pino';
import { MetricsService } from 'src/metrics/metrics.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Knex } from 'knex';
import { clearDatabase, setup, teardown } from 'test/setup';

describe('ProjectsService', () => {
  let service: ProjectsService;
  let module: TestingModule;
  let connection: Knex;

  beforeAll(async () => {
    connection = await setup();
  });

  afterAll(async () => {
    await teardown({ connection });
  });

  beforeEach(async () => {
    module = await Test.createTestingModule({
      providers: [
        ProjectsService,
        ConfigService,
        DatabaseService,
        PaymentsService,
        MediaService,
        MailService,
        SettingsService,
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
          return connection;
        },
      })
      .compile();

    service = module.get<ProjectsService>(ProjectsService);
  });

  afterEach(async () => {
    await module.close();
    await clearDatabase({ connection });
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('find all projects', () => {
    it('should return all projects', async () => {
      const projects = await service.findAll(1);

      expect(projects).toStrictEqual([]);
    });
  });
});
