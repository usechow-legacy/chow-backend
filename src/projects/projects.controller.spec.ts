import { Test, TestingModule } from '@nestjs/testing';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';
import { DatabaseService } from 'src/database/database.service';
import { ConfigService } from '@nestjs/config';
import { PaymentsService } from 'src/payments/payments.service';
import { MediaService } from 'src/media/media.service';
import { MailService } from 'src/mail/mail.service';
import { SettingsService } from 'src/settings/settings.service';
import { getLoggerToken } from 'nestjs-pino';
import { MetricsService } from 'src/metrics/metrics.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { AbilityFactory } from 'src/ability/ability.factory';

describe('ProjectsController', () => {
  let controller: ProjectsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProjectsController],
      providers: [
        AbilityFactory,
        ProjectsService,
        DatabaseService,
        ConfigService,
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
    }).compile();

    controller = module.get<ProjectsController>(ProjectsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
