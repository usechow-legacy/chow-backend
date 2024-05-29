import { BadRequestException, ExecutionContext } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { APIKey } from 'src/settings/entities';
import { MetricsStorageBaseGuard } from './metrics-storage-base.guard';

export class MetricsStorageGuard extends MetricsStorageBaseGuard {
  async getFileLength(context: ExecutionContext): Promise<number> {
    const request: FastifyRequest & { user: APIKey } = context.switchToHttp().getRequest();
    console.log(request);
    const isMultipart = request.isMultipart();

    if (!isMultipart) {
      throw new BadRequestException('multipart/form-data expected.');
    }
    const file = await request.file();

    if (!file) throw new BadRequestException('file expected');

    const fileLen = (await file.toBuffer()).byteLength;
    return fileLen;
  }
}
