import { HttpException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import constants from 'src/constants';
import { DatabaseService } from 'src/database/database.service';
import { Project } from 'src/projects/entities';
import { CreateApiKeyDto } from './dto/create-api-key.dto';
import { APIKey, ApiKeyType } from './entities';

@Injectable()
export class SettingsService {
  constructor(private readonly databaseService: DatabaseService) {}

  async findAllApiKey(project: Project) {
    const api_keys = await this.databaseService
      .connection(constants.database.tables.main.api_keys)
      .where({
        project_id: project.id,
        type: ApiKeyType.USER,
      })
      .select(['id', 'name', 'description', 'api_key', 'created_at', 'updated_at']);

    return api_keys;
  }

  async createApiKey(project: Project, createApiKeyDto: CreateApiKeyDto) {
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

  async updateApiKey(project: Project, apiKeyId: number, createApiKeyDto: CreateApiKeyDto) {
    try {
      const [updatedApiKey] = await this.databaseService
        .connection(constants.database.tables.main.api_keys)
        .update({
          name: createApiKeyDto.name,
          description: createApiKeyDto.description,
        })
        .where({
          id: apiKeyId,
          project_id: project.id,
          type: 'user',
        })
        .returning(['id', 'name', 'description', 'api_key', 'created_at', 'updated_at']);

      if (!updatedApiKey) {
        throw new NotFoundException({
          message: 'api key not found',
          data: { project, apiKeyId, dto: createApiKeyDto },
        });
      }

      return updatedApiKey;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      throw new InternalServerErrorException({
        input: { project, apiKeyId, dto: createApiKeyDto },
        error: { message: error.message, stack: error.stack },
      });
    }
  }

  async removeApiKey(project: Project, adminId: number, apiKeyId: number) {
    const isRemoved = await this.databaseService.connection(constants.database.tables.main.api_keys).del().where({
      id: apiKeyId,
      project_id: project.id,
      type: 'user',
    });

    if (!isRemoved) {
      throw new NotFoundException({ message: 'api key not found', data: { project, adminId, apiKeyId } });
    }
  }
}
