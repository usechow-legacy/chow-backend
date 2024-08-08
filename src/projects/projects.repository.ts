import { Project } from './entities';
import constants from 'src/constants';
import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { ConfigService } from '@nestjs/config';
import { ApiKeyType } from 'src/settings/entities';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';
import { Admin } from 'src/admins/entities';

@Injectable()
export class ProjectsRepository {
  constructor(
    private readonly configService: ConfigService,
    private databaseService: DatabaseService,
    @InjectPinoLogger(ProjectsRepository.name)
    private readonly logger: PinoLogger,
  ) {}

  getByPhysicalName(physicalName: string): Promise<Project> {
    return this.databaseService
      .connection(constants.database.tables.main.projects)
      .where({ physical_name: physicalName })
      .first();
  }

  createProjectSchema(physicalName: string): Promise<boolean | string> {
    return this.databaseService.createProjectSchema(physicalName);
  }

  createLogo(filename: string, path: string): Promise<{ id: number; name: string; path: string }[]> {
    return this.databaseService
      .connection(constants.database.tables.main.logos)
      .insert({
        name: filename.split('-').slice(1).join(''),
        path,
      })
      .returning('*');
  }

  createProject(
    physicalName: string,
    logicalName: string,
    logoId: number,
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

  linkAdminToProject(projectId: number, adminId: number): void {
    this.databaseService.connection(constants.database.tables.main.project_admins).insert({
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

  activateProject(customerId: string): Promise<Project> {
    return this.databaseService
      .connection(constants.database.tables.main.projects)
      .where({ stripe_customer_id: customerId })
      .update({
        active: true,
      })
      .returning('*')
      .first();
  }

  getProjects(adminId: number): Promise<Project[]> {
    return this.databaseService
      .connection(constants.database.tables.main.projects)
      .select('projects.*')
      .join(constants.database.tables.main.project_admins, 'project_admins.project_id', 'projects.id')
      .where('project_admins.admin_id', adminId);
  }

  getProjectAdmins(projectId: number): Promise<Admin[]> {
    return this.databaseService
      .connection<Admin>(constants.database.tables.main.admins)
      .select('admins.id', 'admins.firstname', 'admins.lastname', 'admins.email')
      .join(constants.database.tables.main.project_admins, 'project_admins.admin_id', 'admins.id')
      .where('project_admins.project_id', projectId);
  }

  getProjectLogo(
    projectId: number,
  ): Promise<{ id: number; name: string; path: string; created_at: string; updated_at: string }> {
    return this.databaseService
      .connection(constants.database.tables.main.logos)
      .select('logos.*')
      .join(constants.database.tables.main.projects, 'projects.logo_id', 'logos.id')
      .where('projects.id', projectId)
      .first();
  }

  getSystemApiKey(
    projectId: number,
  ): Promise<{ id: number; name: string; description: string; api_key: string; project_id: number; type: ApiKeyType }> {
    return this.databaseService
      .connection(constants.database.tables.main.api_keys)
      .where({
        project_id: projectId,
        type: ApiKeyType.SYSTEM,
      })
      .first();
  }

  update(id: string, item: Project): Promise<Project> {
    return this.databaseService.connection(constants.database.tables.main.projects).where({ id }).update(item);
  }

  delete(id: string): Promise<Project> {
    return this.databaseService.connection.from(constants.database.tables.main.projects).where({ id }).del();
  }
}
