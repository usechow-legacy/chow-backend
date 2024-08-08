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
import { getConnection } from 'test/connection';
import { ProjectsRepository } from './projects.repository';
import { Project } from './entities';
import { Admin } from 'src/admins/entities';
import { ConflictException, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { ApiKeyType } from 'src/settings/entities';

describe('ProjectsService', () => {
  let repository: ProjectsRepository;
  let service: ProjectsService;
  let paymentsService: PaymentsService;

  const sampleProject = {
    id: 1,
    logical_name: 'Main',
    physical_name: 'main',
    logo_id: 1,
    active: true,
  };

  const sampleAdmin = {
    id: 1,
    firstname: 'John',
    lastname: 'Doe',
    username: 'johndoe',
    email: 'johndoe@hotmail.com',
    hash: 'hasdhdhadhaihsdoiahdoihaoihd',
    client_id: '123456',
    projects: [],
  };

  const sampleApiKey = {
    id: 1,
    name: 'system',
    description: 'system api key',
    api_key: 'hfuhakudhfkuhakfeue36563',
    project_id: 1,
    type: ApiKeyType.SYSTEM,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectsService,
        ConfigService,
        DatabaseService,
        PaymentsService,
        MediaService,
        MailService,
        SettingsService,
        MetricsService,
        ProjectsRepository,
        {
          provide: getLoggerToken('ProjectsService'),
          useValue: {
            info: jest.fn(),
            error: jest.fn(),
          },
        },
        {
          provide: getLoggerToken('ProjectsRepository'),
          useValue: {
            info: jest.fn(),
            error: jest.fn(),
          },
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
      .overrideProvider(MediaService)
      .useValue({
        getPresignedUrl() {
          return new Promise<string>((resolve) => resolve('url'));
        },
      })
      .overrideProvider(PaymentsService)
      .useValue({
        createSubscription() {
          return new Promise<
            | {
                success: boolean;
                data: {
                  customer: string;
                  url: string;
                };
                error?: undefined;
              }
            | {
                success: boolean;
                error: string;
                data?: undefined;
              }
          >((resolve) => resolve({ success: true, data: { customer: 'customer', url: 'url' } }));
        },
        getCustomerBySessionId() {
          return new Promise<string>((resolve) => resolve('customer'));
        },
      })
      .overrideProvider(ProjectsRepository)
      .useValue({
        getByPhysicalName() {
          return new Promise<Project>((resolve) => resolve(null));
        },
        createProjectSchema() {
          return new Promise<boolean | string>((resolve) => resolve(true));
        },
        createLogo() {
          return new Promise<{ id: number; name: string; path: string }[]>((resolve) =>
            resolve([{ id: 1, name: 'logo', path: 'logos/logo' }]),
          );
        },
        createProject() {
          return new Promise<Project[]>((resolve) => resolve([sampleProject as Project]));
        },
        linkAdminToProject() {},
        createApiKey() {},
        activateProject() {
          return new Promise<Project>((resolve) => resolve(sampleProject as Project));
        },
        getProjects() {
          return new Promise<Project[]>((resolve) => resolve([sampleProject as Project]));
        },
        getProjectAdmins() {
          return new Promise<Admin[]>((resolve) => resolve([sampleAdmin as Admin]));
        },
        getProjectLogo() {
          return new Promise((resolve) => resolve({ id: 1, name: 'logo', path: 'logos/logo' }));
        },
        getSystemApiKey() {
          return new Promise((resolve) => resolve(sampleApiKey));
        },
      })
      .compile();

    repository = module.get<ProjectsRepository>(ProjectsRepository);
    service = module.get<ProjectsService>(ProjectsService);
    paymentsService = module.get<PaymentsService>(PaymentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create project', () => {
    it('should check if the physical name already exists', async () => {
      jest
        .spyOn(repository, 'getByPhysicalName')
        .mockImplementation(() => new Promise<Project>((resolve) => resolve(sampleProject as Project)));

      expect(async () => {
        await service.create(
          {
            physical_name: sampleProject.physical_name,
            logical_name: sampleProject.logical_name,
            file_name: 'photo.jpg',
            product: 'free',
          },
          sampleAdmin as Admin,
        );
      }).rejects.toThrow(ConflictException);
    });

    it('should check if the project schema was created', async () => {
      jest
        .spyOn(repository, 'createProjectSchema')
        .mockImplementation(() => new Promise<boolean | string>((resolve) => resolve(false)));

      expect(async () => {
        await service.create(
          {
            physical_name: sampleProject.physical_name,
            logical_name: sampleProject.logical_name,
            file_name: 'photo.jpg',
            product: 'free',
          },
          sampleAdmin as Admin,
        );
      }).rejects.toThrow(InternalServerErrorException);
    });

    it('should check if the payment was created', async () => {
      jest.spyOn(paymentsService, 'createSubscription').mockImplementation(
        () =>
          new Promise<
            | {
                success: boolean;
                data: {
                  customer: string;
                  url: string;
                };
                error?: undefined;
              }
            | {
                success: boolean;
                error: string;
                data?: undefined;
              }
          >((resolve) => resolve({ success: false, error: 'error' })),
      );

      expect(async () => {
        await service.create(
          {
            physical_name: sampleProject.physical_name,
            logical_name: sampleProject.logical_name,
            file_name: 'photo.jpg',
            product: 'free',
          },
          sampleAdmin as Admin,
        );
      }).rejects.toThrow(InternalServerErrorException);
    });

    it('should return the logo and the payment urls', () => {
      expect(
        service.create(
          {
            physical_name: sampleProject.physical_name,
            logical_name: sampleProject.logical_name,
            file_name: 'photo.jpg',
            product: 'free',
          },
          sampleAdmin as Admin,
        ),
      ).resolves.toEqual({ logo_url: 'url', stripe_url: 'url' });
    });
  });

  describe('activate project', () => {
    it('should check if the project exists', async () => {
      jest
        .spyOn(repository, 'activateProject')
        .mockImplementation(() => new Promise<Project>((resolve) => resolve(null)));

      expect(async () => {
        await service.activateProject('session_id');
      }).rejects.toThrow(InternalServerErrorException);
    });

    it('should return the project', () => {
      expect(service.activateProject('session_id')).resolves.toEqual(sampleProject as Project);
    });
  });

  describe('find all', () => {
    it('should return all projects', () => {
      expect(service.findAll(sampleAdmin.id)).resolves.toEqual([
        {
          id: sampleProject.id,
          logical_name: sampleProject.logical_name,
          physical_name: sampleProject.physical_name,
          logo: {
            id: 1,
            name: 'logo',
            path: 'url',
          },
          admins: [sampleAdmin],
          active: sampleProject.active,
        },
      ]);
    });
  });

  describe('find one', () => {
    it('should check if the project exists', async () => {
      expect(async () => {
        await service.findOne(sampleProject.physical_name);
      }).rejects.toThrow(NotFoundException);
    });

    it('should return the project', () => {
      jest
        .spyOn(repository, 'getByPhysicalName')
        .mockImplementation(() => new Promise<Project>((resolve) => resolve(sampleProject as Project)));
      expect(service.findOne(sampleProject.physical_name)).resolves.toEqual({
        id: sampleProject.id,
        logical_name: sampleProject.logical_name,
        physical_name: sampleProject.physical_name,
        api_key: sampleApiKey.api_key,
        logo: {
          id: 1,
          name: 'logo',
          path: 'url',
        },
        admins: [sampleAdmin],
        active: sampleProject.active,
      });
    });
  });
});
