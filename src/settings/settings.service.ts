import { Injectable, NotFoundException } from '@nestjs/common';
import constants from 'src/constants';
import { DatabaseService } from 'src/database/database.service';
import { APIKey, ApiKeyType } from './entities';
import { CreateApiKeyDto } from './dto/create-api-key.dto';

@Injectable()
export class SettingsService {
  constructor(private readonly databaseService: DatabaseService) {}

  // API Keys
  async findAllApiKey(adminId: number, projectPhysicalName: string) {
    const [project] = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .select('*')
      .join(constants.database.tables.main.project_admins, 'projects.id', 'project_admins.project_id')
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
      })
      .select(['id', 'name', 'description', 'api_key', 'created_at', 'updated_at']);

    return api_keys;
  }

  async createApiKey(adminId: number, projectPhysicalName: string, createApiKeyDto: CreateApiKeyDto) {
    const [project] = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .select('projects.*')
      .join(constants.database.tables.main.project_admins, 'projects.id', 'project_admins.project_id')
      .where({
        physical_name: projectPhysicalName,
        admin_id: adminId,
      });

    if (!project) throw new NotFoundException(['project not found']);

    const payload: { project_id: number; project_name: string } = {
      project_id: project.id,
      project_name: project.physical_name,
    };

    const api_key_obj = APIKey.create(payload);
    const api_key = APIKey.encode(api_key_obj);

    await this.databaseService.connection(constants.database.tables.main.api_keys).insert({
      api_key,
      project_id: project.id,
      type: ApiKeyType.USER,
      name: createApiKeyDto.name,
      description: createApiKeyDto.description,
    });

    return { api_key };
  }

  async removeApiKey(projectPhysicalName: string, adminId: number, apiKeyId: number) {
    // Check if the admin has the access to the project
    const [project] = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .select('*')
      .join(constants.database.tables.main.project_admins, 'projects.id', 'project_admins.project_id')
      .where({
        physical_name: projectPhysicalName,
        admin_id: adminId,
      });

    if (!project) throw new NotFoundException(['project not found']);

    const res = await this.databaseService.connection(constants.database.tables.main.api_keys).del().where({
      id: apiKeyId,
    });

    if (!res) throw new NotFoundException('api key not found');
  }
}
