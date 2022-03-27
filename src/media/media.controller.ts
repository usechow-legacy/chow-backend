import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { MediaService } from './media.service';
import { UpdateMediaDto } from './dto/update-media.dto';
import {
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { FileInterceptor } from '@nestjs/platform-express';
import { CreateMediaDto } from './dto/create-media.dto';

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

  // TODO: implementare la validazione
  //       - file required, file type supported (PDF, PGN, JPG, DOCX)
  @Post()
  @UseInterceptors(FileInterceptor('file'))
  async create(
    @UploadedFile() file: Express.Multer.File,
    @Body() createMediaDto: CreateMediaDto,
  ) {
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

  @Get()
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

  @Get(':id')
  async findOne(@Param('id') id: string) {
    try {
      const response = await this.s3.send(
        new GetObjectCommand({ Bucket: process.env.AWS_BUCKET, Key: id }),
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
