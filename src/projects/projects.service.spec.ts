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
import { ConflictException, InternalServerErrorException } from '@nestjs/common';

describe('ProjectsService', () => {
  let repository: ProjectsRepository;
  let service: ProjectsService;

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
      .compile();

    repository = module.get<ProjectsRepository>(ProjectsRepository);
    service = module.get<ProjectsService>(ProjectsService);
  });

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

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create project', () => {
    it('should check if the physical name already exists', async () => {
      jest
        .spyOn(repository, 'getByPhysicalName')
        .mockImplementation(() => new Promise<Project>((resolve) => resolve(sampleProject as Project)));

      expect(
        await service.create(
          {
            physical_name: sampleProject.physical_name,
            logical_name: sampleProject.logical_name,
            file_name: 'photo.jpg',
            product: 'free',
          },
          sampleAdmin as Admin,
        ),
      ).toThrow(new ConflictException());
    });

    it('should check if the project schema was created', async () => {
      jest
        .spyOn(repository, 'getByPhysicalName')
        .mockImplementation(() => new Promise<Project>((resolve) => resolve(null)));
      jest
        .spyOn(repository, 'createProjectSchema')
        .mockImplementation(() => new Promise<boolean | string>((resolve) => resolve(false)));

      expect(
        await service.create(
          {
            physical_name: sampleProject.physical_name,
            logical_name: sampleProject.logical_name,
            file_name: 'photo.jpg',
            product: 'free',
          },
          sampleAdmin as Admin,
        ),
      ).toThrow(new InternalServerErrorException());
    });

    // it('should check if the payment was created', async () => {
    //   jest
    //     .spyOn(repository, 'getByPhysicalName')
    //     .mockImplementation(() => new Promise<Project>((resolve) => resolve(null)));
    //   jest
    //     .spyOn(repository, 'createProjectSchema')
    //     .mockImplementation(() => new Promise<boolean | string>((resolve) => resolve(true)));
    //   jest
    //     .spyOn(repository, 'getLogoPresignedUrl')
    //     .mockImplementation(() => new Promise<string>((resolve) => resolve('url')));
    //   jest.spyOn(repository, 'createLogo').mockImplementation(
    //     () =>
    //       new Promise<{ id: number; name: string; path: string }[]>((resolve) =>
    //         resolve([
    //           {
    //             id: 1,
    //             name: 'logo',
    //             path: 'logos/logo',
    //           },
    //         ]),
    //       ),
    //   );
    //   jest.spyOn(repository, 'createPayment').mockImplementation(
    //     () =>
    //       new Promise<
    //         | {
    //             success: boolean;
    //             data: {
    //               customer: string;
    //               url: string;
    //             };
    //             error?: undefined;
    //           }
    //         | {
    //             success: boolean;
    //             error: string;
    //             data?: undefined;
    //           }
    //       >((resolve) => resolve({ success: false, error: 'error' })),
    //   );

    //   expect(
    //     await service.create(
    //       {
    //         physical_name: sampleProject.physical_name,
    //         logical_name: sampleProject.logical_name,
    //         file_name: 'photo.jpg',
    //         product: 'free',
    //       },
    //       sampleAdmin as Admin,
    //     ),
    //   ).toThrow(new InternalServerErrorException());
    // });

    // it('should return the logo and the payment urls', async () => {
    //   jest
    //     .spyOn(repository, 'getByPhysicalName')
    //     .mockImplementation(() => new Promise<Project>((resolve) => resolve(null)));
    //   jest
    //     .spyOn(repository, 'createProjectSchema')
    //     .mockImplementation(() => new Promise<boolean | string>((resolve) => resolve(true)));
    //   jest
    //     .spyOn(repository, 'getLogoPresignedUrl')
    //     .mockImplementation(() => new Promise<string>((resolve) => resolve('url')));
    //   jest.spyOn(repository, 'createLogo').mockImplementation(
    //     () =>
    //       new Promise<{ id: number; name: string; path: string }[]>((resolve) =>
    //         resolve([
    //           {
    //             id: 1,
    //             name: 'logo',
    //             path: 'logos/logo',
    //           },
    //         ]),
    //       ),
    //   );
    //   jest.spyOn(repository, 'createPayment').mockImplementation(
    //     () =>
    //       new Promise<
    //         | {
    //             success: boolean;
    //             data: {
    //               customer: string;
    //               url: string;
    //             };
    //             error?: undefined;
    //           }
    //         | {
    //             success: boolean;
    //             error: string;
    //             data?: undefined;
    //           }
    //       >((resolve) => resolve({ success: true, data: { customer: 'customer', url: 'url' } })),
    //   );
    //   jest
    //     .spyOn(repository, 'createProject')
    //     .mockImplementation(() => new Promise<Project[]>((resolve) => resolve([sampleProject as Project])));
    //   jest.spyOn(repository, 'linkAdminToProject').mockImplementation(() => {});
    //   jest.spyOn(repository, 'createApiKey').mockImplementation(() => {});

    //   expect(
    //     await service.create(
    //       {
    //         physical_name: sampleProject.physical_name,
    //         logical_name: sampleProject.logical_name,
    //         file_name: 'photo.jpg',
    //         product: 'free',
    //       },
    //       sampleAdmin as Admin,
    //     ),
    //   ).toEqual({ logo_url: 'url', payment_url: 'url' });
    // });
  });
});
