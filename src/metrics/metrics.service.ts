import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, InternalServerErrorException } from '@nestjs/common';
import { RedisCache } from 'cache-manager-redis-yet';
import { DatabaseService } from 'src/database/database.service';

@Injectable()
export class MetricsService {
  private readonly generalErrorMessage = 'Redis error';

  constructor(
    private readonly databaseService: DatabaseService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: RedisCache,
  ) {}

  async getRequestNumber(projectPhysicalName: string) {
    const key = `request_count:${projectPhysicalName}`;

    try {
      const reqCount = await this.cacheManager.get(key);

      return reqCount || 0;
    } catch (error) {
      throw new InternalServerErrorException(this.generalErrorMessage);
    }
  }

  async incrementRequestNumber(projectPhysicalName: string) {
    const key = `request_count:${projectPhysicalName}`;

    try {
      await this.cacheManager.store.client.incr(key);
    } catch (error) {
      throw new InternalServerErrorException(this.generalErrorMessage);
    }
  }

  async getUsedStorageSpace(projectPhysicalName: string) {
    const key = `storage_space:${projectPhysicalName}`;

    try {
      const storageSpace = await this.cacheManager.get(key);

      return storageSpace || 0;
    } catch (error) {
      throw new InternalServerErrorException(this.generalErrorMessage);
    }
  }

  async addUsedStorageSpace(projectPhysicalName: string, bytes: number) {
    const key = `storage_space:${projectPhysicalName}`;

    try {
      await this.cacheManager.store.client.incrBy(key, bytes);
    } catch (error) {
      throw new InternalServerErrorException(this.generalErrorMessage);
    }
  }

  async removeUsedStorageSpace(projectPhysicalName: string, bytes: number) {
    const key = `storage_space:${projectPhysicalName}`;

    try {
      const bytesLeft = await this.cacheManager.store.client.decrBy(key, bytes);
      if (bytesLeft < 0) {
        await this.cacheManager.set(key, 0);
      }
    } catch (error) {
      throw new InternalServerErrorException(this.generalErrorMessage);
    }
  }
}
