import { Injectable } from '@nestjs/common';
import {
  PutObjectCommand,
  PutObjectCommandInput,
  S3Client,
} from '@aws-sdk/client-s3';
import { CreateStorageDto } from './dto/create-storage.dto';
import { UpdateStorageDto } from './dto/update-storage.dto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class StorageService {
  private s3: S3Client;

  constructor(private configService: ConfigService) {
    this.s3 = new S3Client({
      endpoint: `https://${this.configService.get<string>(
        'spaces.region',
      )}.digitaloceanspaces.com`,
      region: this.configService.get<string>('spaces.region'),
      credentials: {
        accessKeyId: this.configService.get<string>('spaces.accessKey'),
        secretAccessKey: this.configService.get<string>('spaces.secretKey'),
      },
    });
  }

  async create(file: Express.Multer.File, createStorageDto: CreateStorageDto) {
    const key = createStorageDto.id + '-' + file.originalname;

    const params: PutObjectCommandInput = {
      Bucket: this.configService.get<string>('spaces.bucket'),
      Body: file.buffer,
      ACL: 'public-read',
      Key: `test/${key}`,
    };

    try {
      const response = await this.s3.send(new PutObjectCommand(params));

      return { ...response, key };
    } catch (error) {
      return error;
    }
  }

  findAll() {
    return `This action returns all storage`;
  }

  findOne(id: number) {
    return `This action returns a #${id} storage`;
  }

  update(id: number, updateStorageDto: UpdateStorageDto) {
    return `This action updates a #${id} storage`;
  }

  remove(id: number) {
    return `This action removes a #${id} storage`;
  }
}
