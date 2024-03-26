import { CanActivate, ExecutionContext, Inject, UnauthorizedException } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import constants from 'src/constants';
import { DatabaseService } from 'src/database/database.service';
import { APIKey } from '../entities';

export class ApiKeyGuard implements CanActivate {
  constructor(
    @Inject(DatabaseService)
    private readonly databaseService: DatabaseService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: FastifyRequest = context.switchToHttp().getRequest();

    const api_key = request.headers['x-api-key'];

    if (!api_key) throw new UnauthorizedException('missing x-api-key header');

    const [apikeyFound] = await this.databaseService
      .connection(constants.database.tables.main.api_keys)
      .select('*')
      .where({
        api_key,
      });
    if (!apikeyFound) throw new UnauthorizedException('invalid api key');

    (request as unknown as { [key: string]: unknown }).user = APIKey.decode(String(api_key));

    return true;
  }
}
