import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from 'src/database/database.service';
import { CreateMediaDto, UpdateMediaDto } from './dto';
import {
  DeleteObjectCommand,
  DeleteObjectCommandInput,
  DeleteObjectsCommand,
  DeleteObjectsCommandInput,
  GetObjectCommand,
  ListObjectsCommand,
  ObjectIdentifier,
  PutObjectCommand,
  PutObjectCommandInput,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import constants from 'src/constants';
import { Knex } from 'knex';
import { v4 } from 'uuid';
import { lookup } from 'mime-types';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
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

  async findAll(connection: Knex) {
    const projectKey = connection.client.config.connection.database;

    const mediaCollection = await connection(
      constants.database.tables.tenant.media,
    );

    const promises = mediaCollection.map(async (media) => {
      const presignedUrl = await this._getPresignedUrl(
        new GetObjectCommand({
          Bucket: this.configService.get<string>('spaces.bucket'),
          Key: `projects/${projectKey}/media/${media.resource_name}`,
        }),
      );
      return { ...media, url: presignedUrl };
    });

    return Promise.all(promises);
  }

  async findOne(connection: Knex, mediaId: number) {
    if (!mediaId)
      throw new BadRequestException(['media id must be present in the param']);

    const projectKey = connection.client.config.connection.database;

    const [media] = await connection(constants.database.tables.tenant.media)
      .select('*')
      .where({
        id: mediaId,
      });

    if (!media) throw new NotFoundException(['media not found']);

    const presignedUrl = await this._getPresignedUrl(
      new GetObjectCommand({
        Bucket: this.configService.get<string>('spaces.bucket'),
        Key: `projects/${projectKey}/media/${media.resource_name}`,
      }),
    );

    return { ...media, url: presignedUrl };
  }

  async create(connection: Knex, createMediaDto: CreateMediaDto) {
    const resourceName = this._generateFileKey(createMediaDto.filename);

    try {
      const [mediaTypeMatched] = await this.databaseService
        .connection(constants.database.tables.main.media_types)
        .select('*')
        .where({ mimetype: lookup(createMediaDto.filename) });

      const [media] = await connection(constants.database.tables.tenant.media)
        .insert({
          name: createMediaDto.name,
          resource_name: resourceName,
          description: createMediaDto.description,
          media_type_id: mediaTypeMatched ? mediaTypeMatched.id : undefined,
        })
        .returning('*');

      const url = await this._getPresignedUrl(
        new PutObjectCommand({
          Bucket: this.configService.get<string>('spaces.bucket'),
          Key: `projects/${connection.client.config.connection.database}/media/${resourceName}`,
          ACL: 'public-read',
        }),
      );

      return {
        ...media,
        url,
      };
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException('Database error');
    }
  }

  async update(
    connection: Knex,
    mediaId: number,
    updateMediaDto: UpdateMediaDto,
  ) {
    const projectKey = connection.client.config.connection.database;

    const [media] = await connection(constants.database.tables.tenant.media)
      .select('*')
      .where({
        id: mediaId,
      });

    if (!media) throw new NotFoundException(['media to be updated not found']);

    if (!updateMediaDto.name && !updateMediaDto.description)
      throw new BadRequestException(['one field must be provided at least']);

    let mediaUpdated;
    try {
      [mediaUpdated] = await connection(constants.database.tables.tenant.media)
        .update({
          name: updateMediaDto.name ? updateMediaDto.name : undefined,
          description: updateMediaDto.description
            ? updateMediaDto.description
            : undefined,
        })
        .where({ id: mediaId })
        .returning('*');
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException();
    }

    const resourcePath = `projects/${projectKey}/media/${mediaUpdated.resource_name}`;

    return {
      ...mediaUpdated,
      url: `https://cdn.usechow.com/${resourcePath}`,
    };
  }

  async remove(connection: Knex, mediaId: number) {
    const [media] = await connection(
      constants.database.tables.tenant.media,
    ).where({
      id: mediaId,
    });

    if (!media) throw new NotFoundException(['media to be deleted not found']);

    const projectKey = connection.client.config.connection.database;

    const resourcePath = `projects/${projectKey}/media/${media.resource_name}`;

    try {
      await this.CDNremoveFile(resourcePath);
    } catch (error) {
      console.log(error);
      throw error;
    }

    await connection(constants.database.tables.tenant.media).del().where({
      id: mediaId,
    });
  }

  /**
   * Upload file to CDN using AWS S3 SDK
   *
   * @param file File to upload
   * @param path Destination path
   * @example `uploadFile(file, 'test/file.txt')`
   */
  async CDNuploadFile(file: Express.Multer.File, path: string) {
    const params: PutObjectCommandInput = {
      Bucket: this.configService.get<string>('spaces.bucket'),
      Body: file.buffer,
      ACL: 'public-read',
      Key: path,
    };

    try {
      await this.s3.send(new PutObjectCommand(params));
    } catch (error) {
      console.log(`AWS S3 upload file exception: ${error}`);
      throw new InternalServerErrorException('Error during file uploading');
    }
  }

  /**
   * Remove file to CDN using AWS S3 SDK
   *
   * @param path File path
   * @example `removeFile('test/file.txt')`
   */
  async CDNremoveFile(path: string) {
    const params: DeleteObjectCommandInput = {
      Bucket: this.configService.get<string>('spaces.bucket'),
      Key: path,
    };

    try {
      await this.s3.send(new DeleteObjectCommand(params));
    } catch (error) {
      console.log(`AWS S3 remove file exception: ${error}`);
      throw new InternalServerErrorException('Error during file removing');
    }
  }

  private async CDNlistFiles(directoryPath?: string) {
    const params = {
      Bucket: this.configService.get<string>('spaces.bucket'),
      Delimiter: directoryPath ? '/' : undefined,
      Prefix: directoryPath ? directoryPath + '/' : undefined,
    };

    try {
      const data = await this.s3.send(new ListObjectsCommand(params));
      return data;
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException();
    }
  }

  async CDNremoveProjectDir(projectKey: string) {
    const res = await this.CDNlistFiles(`projects/${projectKey}`);

    if (!res.Contents) return;

    const objects: ObjectIdentifier[] = [];
    res.Contents.forEach((content) => {
      const obj: ObjectIdentifier = { Key: content.Key };
      objects.push(obj);
    });

    const params: DeleteObjectsCommandInput = {
      Bucket: this.configService.get<string>('spaces.bucket'),
      Delete: { Objects: objects },
    };

    try {
      await this.s3.send(new DeleteObjectsCommand(params));
    } catch (error) {
      console.log(`AWS S3 remove file exception: ${error}`);
      throw new InternalServerErrorException();
    }
  }

  /**
   * This method is used to generate key for file
   *
   * @param filename Filename to generate key
   * @returns The generated key
   */
  _generateFileKey = (filename: string) => {
    const ts = new Date().getTime().toString(16);

    return `${v4()}_${ts}_${filename.replace(/[^a-zA-Z0-9_.]/g, '')}`;
  };

  /**
   * This method is used to get presigned url for uploading or downloading file
   *
   * @param command Command to get presigned url
   * @returns Presigned url
   */
  _getPresignedUrl = async (command: GetObjectCommand | PutObjectCommand) => {
    try {
      const url = await getSignedUrl(this.s3, command, {
        expiresIn: 60 * 60 * 24 * 7,
      });

      return url;
    } catch (error) {
      this.logger.error(error);
      throw new InternalServerErrorException(error);
    }
  };
}
