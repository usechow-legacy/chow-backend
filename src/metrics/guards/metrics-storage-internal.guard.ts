import { ExecutionContext } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { MetricsStorageBaseGuard } from './metrics-storage-base.guard';
import { CreateMediaInternalDto } from 'src/media/dto';

export class MetricsStorageInternalGuard extends MetricsStorageBaseGuard {
  async getFileLength(context: ExecutionContext): Promise<number> {
    const request: FastifyRequest = context.switchToHttp().getRequest();

    // We don't need to verify if the size paramater is in the body
    // because even if the guard pass all the checks, the dto validation
    // will fail.
    // We return a number to prevent the rest of the code from crashing
    const fileLen = (request.body as CreateMediaInternalDto).size || 0;
    return fileLen;
  }
}
