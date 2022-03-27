import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  StreamableFile,
} from '@nestjs/common';
import { MediaService } from './media.service';
import { CreateMediaDto } from './dto/create-media.dto';
import { UpdateMediaDto } from './dto/update-media.dto';
import {
  GetObjectCommand,
  ListObjectsV2Command,
  S3Client,
} from '@aws-sdk/client-s3';
import { createReadStream, ReadStream } from 'fs';

@Controller('media')
export class MediaController {
  private s3: S3Client;
  constructor(private readonly mediaService: MediaService) {
    this.s3 = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });
  }

  @Post()
  create(@Body() createMediaDto: CreateMediaDto) {
    this.mediaService.create(createMediaDto);
  }

  @Get()
  async findAll() {
    try {
      const response = await this.s3.send(
        new ListObjectsV2Command({ Bucket: 'test-chow' }),
      );

      return response.Contents;
    } catch (error) {
      console.log(error);
      return error;
    }
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    try {
      const response = await this.s3.send(
        new GetObjectCommand({ Bucket: 'test-chow', Key: id }),
      );

      return response.WebsiteRedirectLocation;
    } catch (error) {
      console.log(error);
      return error;
    }
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateMediaDto: UpdateMediaDto) {
    return this.mediaService.update(+id, updateMediaDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.mediaService.remove(+id);
  }
}
