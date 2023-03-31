import { Injectable, NotFoundException } from '@nestjs/common';
import { retry } from 'rxjs';
import constants from 'src/constants';
import { DatabaseService } from 'src/database/database.service';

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
