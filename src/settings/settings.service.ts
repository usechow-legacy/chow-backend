import { Injectable, NotFoundException } from '@nestjs/common';
import constants from 'src/constants';
import { DatabaseService } from 'src/database/database.service';
import { APIKey } from './entities';

@Injectable()
export class SettingsService {
  constructor(private readonly databaseService: DatabaseService) {}

  // API Keys
  async apikeys_findAll(projectPhysicalName: string) {
    const api_keys = await this.databaseService
      .connection(constants.database.tables.main.api_keys)
      .join('projects', 'projects.id', 'api_keys.project_id')
      .where({
        physical_name: projectPhysicalName,
      });

    return api_keys;
  }

  async apikeys_create(projectPhysicalName: string) {
    const [project] = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .select('*')
      .where({
        physical_name: projectPhysicalName,
      });

    if (!project) throw new NotFoundException(['project not found']);

    // API Key format: 1 rand number (between 0 and 15, both included, hex format) - timestamp (hex format) - dot - payload (base64 encoded)
    const payload: any = {
      project_id: project.id,
      project_name: project.physical_name,
    };

    const api_key = new APIKey(payload);

    return APIKey.encode(api_key);
  }

  async apikeys_remove(apiKeyId: string) {
    try {
      await this.databaseService
        .connection(constants.database.tables.main.api_keys)
        .del()
        .where({
          id: apiKeyId,
        });
    } catch (error) {
      throw new NotFoundException('api key not found');
    }
  }
  ///////////////////////////////
}
