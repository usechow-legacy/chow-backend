import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { MetricsService } from '../metrics.service';
import { APIKey } from 'src/settings/entities';

@Injectable()
export class MetricsRequestGuard implements CanActivate {
  constructor(private readonly metricsService: MetricsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: FastifyRequest & { user: APIKey } = context.switchToHttp().getRequest();
    const { project_name }: { project_name: string } = request.user.payload;

    const reqCount = await this.metricsService.getRequestNumber(project_name);

    if (reqCount >= 1_000_000) return false;
    await this.metricsService.incrementRequestNumber(project_name);

    return true;
  }
}
