import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import constants from 'src/constants';
import { DatabaseService } from 'src/database/database.service';
import { APIKey, ApiKeyType } from './entities';
import { CreateApiKeyDto } from './dto/create-api-key.dto';

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);

  constructor(private readonly databaseService: DatabaseService) {}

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

  async updateApiKey(apiKeyId: number, createApiKeyDto: CreateApiKeyDto) {
    try {
      const updatedApiKey = await this.databaseService
        .connection(constants.database.tables.main.api_keys)
        .update({
          name: createApiKeyDto.name,
          description: createApiKeyDto.description,
        })
        .where({
          id: apiKeyId,
        })
        .returning(['id', 'name', 'description', 'api_key', 'created_at', 'updated_at']);

      if (!updatedApiKey) {
        this.logger.log({
          message: 'Error during editApiKey',
          error: 'api key not found',
          data: { id: apiKeyId, dto: createApiKeyDto },
        });
        throw new NotFoundException('api key not found');
      }

      return updatedApiKey;
    } catch (error) {
      this.logger.error({ message: 'Error during editApiKey', error: error.message, stack: error.stack });
      throw error;
    }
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
