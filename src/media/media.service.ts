import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreateMediaDto, CreateMediaInternalDto, UpdateMediaDto } from './dto';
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
import { Project } from 'src/projects/entities';
import { MemoryStorageFile } from '@blazity/nest-file-fastify';
import { MetricsService } from 'src/metrics/metrics.service';
import { File } from '@nest-lab/fastify-multer';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private s3: S3Client;

  constructor(
    private configService: ConfigService,
    private metricsService: MetricsService,
  ) {
    this.s3 = new S3Client({
      endpoint: `https://${this.configService.get<string>('spaces.region')}.digitaloceanspaces.com`,
      region: this.configService.get<string>('spaces.region'),
      credentials: {
        accessKeyId: this.configService.get<string>('spaces.key.access'),
        secretAccessKey: this.configService.get<string>('spaces.key.secret'),
      },
    });
  }

  async findAll(connection: Knex, project: Project) {
    const mediaCollection = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.media);

    const promises = mediaCollection.map(async (media) => {
      const presignedUrl = await this.getPresignedUrl(
        new GetObjectCommand({
          Bucket: this.configService.get<string>('spaces.bucket'),
          Key: `projects/${project.physical_name}/media/${media.resource_name}`,
        }),
      );
      return { ...media, url: presignedUrl };
    });

    return Promise.all(promises);
  }

  async findOne(connection: Knex, project: Project, mediaId: number) {
    if (!mediaId) throw new BadRequestException(['media id must be present in the param']);

    const [media] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.media)
      .select('*')
      .where({
        id: mediaId,
      });

    if (!media) throw new NotFoundException(['media not found']);

    const presignedUrl = await this.getPresignedUrl(
      new GetObjectCommand({
        Bucket: this.configService.get<string>('spaces.bucket'),
        Key: `projects/${project.physical_name}/media/${media.resource_name}`,
      }),
    );

    return { ...media, url: presignedUrl };
  }

  async create_internal(connection: Knex, project: Project, createMediaDto: CreateMediaInternalDto) {
    const resourceName = this._generateFileKey(createMediaDto.filename);

    try {
      const [mediaTypeMatched] = await connection
        .from(constants.database.tables.main.media_types)
        .select('*')
        .where({ mimetype: lookup(createMediaDto.filename) });

      const [media] = await connection
        .withSchema(project.physical_name)
        .into(constants.database.tables.tenant.media)
        .insert({
          name: createMediaDto.name,
          resource_name: resourceName,
          description: createMediaDto.description,
          media_type_id: mediaTypeMatched ? mediaTypeMatched.id : undefined,
          size: createMediaDto.size,
        })
        .returning('*');

      const url = await this.getPresignedUrl(
        new PutObjectCommand({
          Bucket: this.configService.get<string>('spaces.bucket'),
          Key: `projects/${project.physical_name}/media/${resourceName}`,
          ACL: 'public-read',
        }),
      );
      await this.metricsService.addUsedStorageSpace(project.physical_name, createMediaDto.size);
      return {
        ...media,
        url,
      };
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException('Database error');
    }
  }

  async create(connection: Knex, project: Project, createMediaDto: CreateMediaDto, file: MemoryStorageFile) {
    const resourceName = v4();

    try {
      const [mediaTypeMatched] = await connection
        .from(constants.database.tables.main.media_types)
        .select('*')
        .where({ mimetype: file.mimetype });

      const [media] = await connection
        .withSchema(project.physical_name)
        .into(constants.database.tables.tenant.media)
        .insert({
          name: createMediaDto.name,
          resource_name: resourceName,
          description: createMediaDto.description,
          media_type_id: mediaTypeMatched ? mediaTypeMatched.id : undefined,
          size: file.size,
        })
        .returning('*');

      await this.CDNuploadFile(file, `projects/${project.physical_name}/media/${resourceName}`);
      await this.metricsService.addUsedStorageSpace(project.physical_name, file.size);

      // Generate the url for accessing to the resource and return it
      const presignedUrl = await this.getPresignedUrl(
        new GetObjectCommand({
          Bucket: this.configService.get<string>('spaces.bucket'),
          Key: `projects/${project.physical_name}/media/${media.resource_name}`,
        }),
      );

      return {
        ...media,
        url: presignedUrl,
      };
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException('Database error');
    }
  }

  async update(connection: Knex, project: Project, mediaId: number, updateMediaDto: UpdateMediaDto) {
    const [media] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.media)
      .select('*')
      .where({
        id: mediaId,
      });

    if (!media) throw new NotFoundException(['media to be updated not found']);

    if (!updateMediaDto.name && !updateMediaDto.description)
      throw new BadRequestException(['one field must be provided at least']);

    let mediaUpdated;
    try {
      [mediaUpdated] = await connection
        .withSchema(project.physical_name)
        .into(constants.database.tables.tenant.media)
        .update({
          name: updateMediaDto.name ? updateMediaDto.name : undefined,
          description: updateMediaDto.description ? updateMediaDto.description : undefined,
          size: updateMediaDto.size ? updateMediaDto.size : undefined,
        })
        .where({ id: mediaId })
        .returning('*');
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException();
    }

    const resourcePath = `projects/${project.physical_name}/media/${mediaUpdated.resource_name}`;

    return {
      ...mediaUpdated,
      url: `https://cdn.usechow.com/${resourcePath}`,
    };
  }

  async remove(connection: Knex, project: Project, mediaId: number) {
    const [media] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.media)
      .where({
        id: mediaId,
      });

    if (!media) {
      throw new NotFoundException(['media to be deleted not found']);
    }

    try {
      const resourcePath = `projects/${project.physical_name}/media/${media.resource_name}`;
      await this.CDNremoveFile(resourcePath);
      await this.metricsService.removeUsedStorageSpace(project.physical_name, media.size);
    } catch (error) {
      console.log(error);
      throw error;
    }

    await connection.withSchema(project.physical_name).from(constants.database.tables.tenant.media).del().where({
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
  async CDNuploadFile(file: MemoryStorageFile | File, path: string) {
    try {
      const params: PutObjectCommandInput = {
        Bucket: this.configService.get<string>('spaces.bucket'),
        Body: file.buffer,
        ACL: 'public-read',
        Key: path,
      };

      return this.s3.send(new PutObjectCommand(params));
    } catch (error) {
      this.logger.error({
        message: 'projects.service, updateLogo',
        error: error.message,
        stack: error.stack,
        data: { file, path },
      });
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
      this.logger.error({
        message: 'media.service, CDNremoveFile',
        error: error.message,
        stack: error.stack,
        data: { path },
      });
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
    return `${v4()}_${filename.replace(/[^a-zA-Z0-9_.]/g, '')}`;
  };

  /**
   * This method is used to get presigned url for uploading or downloading file
   *
   * @param command Command to get presigned url
   * @returns Presigned url
   */
  getPresignedUrl = async (command: GetObjectCommand | PutObjectCommand) => {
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
