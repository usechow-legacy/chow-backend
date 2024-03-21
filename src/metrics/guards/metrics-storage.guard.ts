import { BadRequestException, CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { MetricsService } from '../metrics.service';
import { APIKey } from 'src/settings/entities';

@Injectable()
export class MetricsStorageGuard implements CanActivate {
  constructor(private readonly metricsService: MetricsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: FastifyRequest & { user: APIKey } = context.switchToHttp().getRequest();
    const { project_name }: { project_name: string } = request.user.payload;
    const isMultipart = request.isMultipart();

    if (!isMultipart) {
      throw new BadRequestException('multipart/form-data expected.');
    }
    const file = await request.file();

    if (!file) throw new BadRequestException('file expected');

    const fileLen = (await file.toBuffer()).byteLength;
    const usedSpace = await this.metricsService.getUsedStorageSpace(project_name);

    if (usedSpace + fileLen > 1024 * 1024 * 1024 /* 1 GB */) return false;

    return true;
  }
}
