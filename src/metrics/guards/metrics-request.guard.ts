import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { MetricsService } from '../metrics.service';
import { APIKey, ApiKeyType } from 'src/settings/entities';
import { DatabaseService } from 'src/database/database.service';
import constants from 'src/constants';

@Injectable()
export class MetricsRequestGuard implements CanActivate {
  constructor(
    private readonly metricsService: MetricsService,
    private readonly databaseService: DatabaseService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: FastifyRequest & { user: APIKey } = context.switchToHttp().getRequest();
    const { project_name } = request.user.payload as { project_name: string };

    // If the requester is Chow (ApiKeyType == SYSTEM), skip the checks
    const [isApiKeyTypeUser] = await this.databaseService.connection(constants.database.tables.main.api_keys).where({
      api_key: APIKey.encode(request.user),
      type: ApiKeyType.USER,
    });
    if (!isApiKeyTypeUser) return true;

    const reqCount = await this.metricsService.getRequestNumber(project_name);

    if (reqCount >= 1_000_000) return false;
    await this.metricsService.incrementRequestNumber(project_name);

    return true;
  }
}
