import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { MetricsService } from '../metrics.service';
import { APIKey } from 'src/settings/entities';
import { Project } from 'src/projects/entities';
import { Admin } from 'src/admins/entities';

@Injectable()
export class MetricsRequestGuard implements CanActivate {
  constructor(private readonly metricsService: MetricsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: FastifyRequest & { project: Project; user: APIKey | Admin } = context.switchToHttp().getRequest();
    const project = request.project;

    if (request.user instanceof Admin) {
      return true;
    }

    const reqCount = await this.metricsService.getRequestNumber(project.physical_name);

    if (reqCount >= 1_000_000) return false;
    await this.metricsService.incrementRequestNumber(project.physical_name);

    return true;
  }
}
