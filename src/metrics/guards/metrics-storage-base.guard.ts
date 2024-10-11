import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { MetricsService } from '../metrics.service';
import { Project } from 'src/projects/entities';

@Injectable()
export abstract class MetricsStorageBaseGuard implements CanActivate {
  constructor(private readonly metricsService: MetricsService) {}

  abstract getFileLength(context: ExecutionContext): Promise<number>;

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: FastifyRequest & { project: Project } = context.switchToHttp().getRequest();

    const fileLen = await this.getFileLength(context);
    const usedSpace = await this.metricsService.getUsedStorageSpace(request.project.physical_name);

    if (usedSpace + fileLen > 1024 * 1024 * 1024 /* 1 GB */) return false;

    return true;
  }
}
