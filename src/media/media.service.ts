import {
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';
import { CreateMediaDto } from './dto/create-media.dto';
import { UpdateMediaDto } from './dto/update-media.dto';

@Injectable()
export class MediaService {
  private s3: S3Client;

  constructor() {
    this.s3 = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });
  }

  async create(file: Express.Multer.File, createMediaDto: CreateMediaDto) {
    const key = createMediaDto.fileId + '-' + file.originalname;

    try {
      const response = await this.s3.send(
        new PutObjectCommand({
          Bucket: process.env.AWS_BUCKET,
          Body: file.buffer,
          Key: key,
        }),
      );

      return { ...response, key };
    } catch (error) {
      return error;
    }
  }

  async findAll() {
    try {
      const response = await this.s3.send(
        new ListObjectsV2Command({ Bucket: process.env.AWS_BUCKET }),
      );

      return response.Contents;
    } catch (error) {
      console.log(error);
      return error;
    }
  }

  async findOne(id: string) {
    try {
      const response = await this.s3.send(
        new GetObjectCommand({ Bucket: process.env.AWS_BUCKET, Key: id }),
      );

      return response.ContentLength;
    } catch (error) {
      console.log(error);
      return error;
    }
  }

  update(id: number, updateMediaDto: UpdateMediaDto) {
    return `This action updates a #${id} media`;
  }

  remove(id: number) {
    return `This action removes a #${id} media`;
  }
}
