import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { APIKey } from 'src/settings/entities';
import { MetricsService } from '../metrics.service';

@Injectable()
export abstract class MetricsStorageBaseGuard implements CanActivate {
  constructor(private readonly metricsService: MetricsService) {}

  abstract getFileLength(context: ExecutionContext): Promise<number>;

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: FastifyRequest & { user: APIKey } = context.switchToHttp().getRequest();
    const { project_name } = request.user.payload as { project_name: string };

    const fileLen = await this.getFileLength(context);
    const usedSpace = await this.metricsService.getUsedStorageSpace(project_name);

    if (usedSpace + fileLen > 1024 * 1024 * 1024 /* 1 GB */) return false;

    return true;
  }
}
