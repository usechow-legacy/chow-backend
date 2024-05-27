import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { RedisCache } from 'cache-manager-redis-yet';
import { DatabaseService } from 'src/database/database.service';
import { convertoBytesToMegabytes } from 'src/lib/utils';

@Injectable()
export class MetricsService {
  private readonly logger = new Logger(MetricsService.name);
  private readonly generalErrorMessage = 'Redis error';

  constructor(
    private readonly databaseService: DatabaseService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: RedisCache,
  ) {}

  async getRequestNumber(projectPhysicalName: string): Promise<number> {
    const key = `request_count:${projectPhysicalName}`;

    try {
      const reqCount: number = await this.cacheManager.get(key);

      return reqCount || 0;
    } catch (error) {
      this.logger.error({ message: 'Error in getRequestNumber', error: error });
      throw new InternalServerErrorException(this.generalErrorMessage);
    }
  }

  async incrementRequestNumber(projectPhysicalName: string): Promise<number> {
    const key = `request_count:${projectPhysicalName}`;

    try {
      return await this.cacheManager.store.client.incr(key);
    } catch (error) {
      this.logger.error({ message: 'Error in incrementRequestNumber', error: error });
      throw new InternalServerErrorException(this.generalErrorMessage);
    }
  }

  async getUsedStorageSpace(projectPhysicalName: string): Promise<number> {
    const key = `storage_space:${projectPhysicalName}`;

    try {
      const storageSpace: number = await this.cacheManager.get(key);

      return storageSpace || 0;
    } catch (error) {
      this.logger.error({ message: 'Error in getUsedStorageSpace', error: error });
      throw new InternalServerErrorException(this.generalErrorMessage);
    }
  }

  async addUsedStorageSpace(projectPhysicalName: string, bytes: number): Promise<number> {
    const key = `storage_space:${projectPhysicalName}`;

    try {
      return await this.cacheManager.store.client.incrBy(key, convertoBytesToMegabytes(bytes));
    } catch (error) {
      this.logger.error({ message: 'Error in addUsedStorageSpace', error: error });
      throw new InternalServerErrorException(this.generalErrorMessage);
    }
  }

  async removeUsedStorageSpace(projectPhysicalName: string, bytes: number): Promise<number> {
    const key = `storage_space:${projectPhysicalName}`;

    try {
      const bytesLeft = await this.cacheManager.store.client.decrBy(key, convertoBytesToMegabytes(bytes));
      if (bytesLeft < 0) {
        await this.cacheManager.set(key, 0);
      }
      return bytesLeft < 0 ? 0 : bytesLeft;
    } catch (error) {
      this.logger.error({ message: 'Error in removeUsedStorageSpace', error: error });
      throw new InternalServerErrorException(this.generalErrorMessage);
    }
  }
}
