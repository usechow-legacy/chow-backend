import { Injectable, NotFoundException } from '@nestjs/common';
import constants from 'src/constants';
import { DatabaseService } from 'src/database/database.service';
import { APIKey, ApiKeyType } from './entities';

@Injectable()
export class SettingsService {
  constructor(private readonly databaseService: DatabaseService) {}

  // API Keys
  async apikeys_findAll(adminId: number, projectPhysicalName: string) {
    const [project] = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .select('*')
      .join(
        constants.database.tables.main.project_admins,
        'projects.id',
        'project_admins.project_id',
      )
      .where({
        physical_name: projectPhysicalName,
        admin_id: adminId,
      });

    if (!project) throw new NotFoundException(['project not found']);

    const api_keys = await this.databaseService
      .connection(constants.database.tables.main.api_keys)
      .where({
        project_id: project.id,
        type: ApiKeyType.USER,
      });

    return api_keys;
  }

  async apikeys_create(adminId: number, projectPhysicalName: string) {
    const [project] = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .select('projects.*')
      .join(
        constants.database.tables.main.project_admins,
        'projects.id',
        'project_admins.project_id',
      )
      .where({
        physical_name: projectPhysicalName,
        admin_id: adminId,
      });

    if (!project) throw new NotFoundException(['project not found']);

    // API Key format: 1 rand number (between 0 and 15, both included, hex format) - timestamp (hex format) - dot - payload (base64 encoded)
    const payload: any = {
      project_id: project.id,
      project_name: project.physical_name,
    };

    const api_key_obj = APIKey.create(payload);
    const api_key = APIKey.encode(api_key_obj);

    await this.databaseService
      .connection(constants.database.tables.main.api_keys)
      .insert({
        api_key,
        project_id: project.id,
        type: ApiKeyType.USER,
      });

    return { api_key };
  }

  async apikeys_remove(
    projectPhysicalName: string,
    adminId: number,
    apiKeyId: number,
  ) {
    // Check if the admin has the access to the project
    const [project] = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .select('*')
      .join(
        constants.database.tables.main.project_admins,
        'projects.id',
        'project_admins.project_id',
      )
      .where({
        physical_name: projectPhysicalName,
        admin_id: adminId,
      });

    if (!project) throw new NotFoundException(['project not found']);
    ////////////////////////////////

    const res = await this.databaseService
      .connection(constants.database.tables.main.api_keys)
      .del()
      .where({
        id: apiKeyId,
      });

    if (!res) throw new NotFoundException('api key not found');
  }
  ///////////////////////////////
}
