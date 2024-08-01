import { Project } from './entities';
import constants from 'src/constants';
import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { MediaService } from 'src/media/media.service';
import { ConfigService } from '@nestjs/config';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { PaymentsService } from 'src/payments/payments.service';
import { ApiKeyType } from 'src/settings/entities';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

@Injectable()
export class ProjectsRepository {
  constructor(
    private readonly configService: ConfigService,
    private databaseService: DatabaseService,
    private mediaService: MediaService,
    private readonly paymentsService: PaymentsService,
    @InjectPinoLogger(ProjectsRepository.name)
    private readonly logger: PinoLogger,
  ) {}

  getAll(): Promise<Project[]> {
    return this.databaseService.connection(constants.database.tables.main.projects);
  }

  getByPhysicalName(physicalName: string): Promise<Project> {
    return this.databaseService
      .connection(constants.database.tables.main.projects)
      .where({ physical_name: physicalName })
      .first();
  }

  createProjectSchema(physicalName: string): Promise<boolean | string> {
    return this.databaseService.createProjectSchema(physicalName);
  }

  getLogoPresignedUrl(filename: string): Promise<string> {
    return this.mediaService.getPresignedUrl(
      new PutObjectCommand({
        Bucket: this.configService.get<string>('spaces.bucket'),
        Key: `logos/${filename}`,
        ACL: 'public-read',
      }),
    );
  }

  createLogo(filename: string, path: string) {
    return this.databaseService
      .connection(constants.database.tables.main.logos)
      .insert({
        name: filename.split('-').slice(1).join(''),
        path,
      })
      .returning('*');
  }

  createPayment(physicalName: string, product: string, adminEmail: string) {
    return this.paymentsService.createSubscription(physicalName, product, adminEmail);
  }

  createProject(
    physicalName: string,
    logicalName: string,
    logoId: string,
    active: boolean,
    stripeCustomerId: string,
  ): Promise<Project[]> {
    return this.databaseService
      .connection(constants.database.tables.main.projects)
      .insert({
        physical_name: physicalName,
        logical_name: logicalName,
        logo_id: logoId,
        active: active,
        stripe_customer_id: stripeCustomerId,
      })
      .returning('*');
  }

  linkAdminToProject(projectId: number, adminId: number) {
    return this.databaseService.connection(constants.database.tables.main.project_admins).insert({
      project_id: projectId,
      admin_id: adminId,
    });
  }

  createApiKey(apiKey: string, projectId: number, type: ApiKeyType, name: string, description: string) {
    this.databaseService.connection(constants.database.tables.main.api_keys).insert({
      apiKey,
      project_id: projectId,
      type,
      name,
      description,
    });
  }

  update(id: string, item: Project): Promise<Project> {
    return this.databaseService.connection(constants.database.tables.main.projects).where({ id }).update(item);
  }

  delete(id: string): Promise<Project> {
    return this.databaseService.connection.from(constants.database.tables.main.projects).where({ id }).del();
  }
}
