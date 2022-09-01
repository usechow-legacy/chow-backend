import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from 'src/database/database.service';
import { MediaDto } from './dto';
import {
  PutObjectCommand,
  PutObjectCommandInput,
  S3Client,
} from '@aws-sdk/client-s3';
import constants from 'src/constants';
import { FileType } from 'src/utils/file-type.enum';

@Injectable()
export class MediaService {
  private s3: S3Client;

  constructor(
    private readonly databaseService: DatabaseService,
    private configService: ConfigService,
  ) {
    this.s3 = new S3Client({
      endpoint: `https://${this.configService.get<string>(
        'spaces.region',
      )}.digitaloceanspaces.com`,
      region: this.configService.get<string>('spaces.region'),
      credentials: {
        accessKeyId: this.configService.get<string>('spaces.key.access'),
        secretAccessKey: this.configService.get<string>('spaces.key.secret'),
      },
    });
  }

  async findOne(adminId: number, mediaId: number) {
    const [media] = await this.databaseService
      .connection(constants.database.tables.main.media)
      .select('media.*')
      .join(
        constants.database.tables.main.project_admins,
        'media.project_id',
        'project_admins.project_id',
      )
      .where('project_admins.admin_id', adminId)
      .where('media.id', mediaId);

    if (!media) {
      throw new NotFoundException('Media not found!');
    }

    return media;
  }

  async create(file: Express.Multer.File, mediaDto: MediaDto) {
    if (!file) throw new BadRequestException(['file must be present']);

    const ts = new Date().getTime().toString(16);
    const key = `test/${ts}-${file.originalname}`;

    let type: FileType = FileType.FILE;

    if (file.mimetype.includes(FileType.IMAGE)) {
      type = FileType.IMAGE;
    } else if (file.mimetype.includes(FileType.VIDEO)) {
      type = FileType.VIDEO;
    }
    if (file.mimetype.includes(FileType.PDF)) {
      type = FileType.PDF;
    }

    try {
      await this.databaseService
        .connection(constants.database.tables.main.media)
        .insert({
          name: mediaDto.name,
          path: key,
          project_id: mediaDto.projectId,
          type,
        });
    } catch (err) {
      console.log(err);
      throw new NotFoundException(
        `Project with id ${mediaDto.projectId} is not found!`,
      );
    }

    const params: PutObjectCommandInput = {
      Bucket: this.configService.get<string>('spaces.bucket'),
      Body: file.buffer,
      ACL: 'public-read',
      Key: key,
    };

    try {
      await this.s3.send(new PutObjectCommand(params));
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException('Unknow error!');
    }

    return { url: `https://cdn.usechow.com/${key}` };
  }

  update(mediaDto: MediaDto) {
    throw new Error('Method not implemented.');
  }

  remove(mediaDto: MediaDto) {
    throw new Error('Method not implemented.');
  }
}
