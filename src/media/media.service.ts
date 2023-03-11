import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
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
  ListObjectsCommand,
  ObjectIdentifier,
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

  async findAll(adminId: number, projectPhysicalName: string) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const projectKey = projectDb.client.config.connection.database;

    const mediaCollection = await projectDb(
      constants.database.tables.tenant.media,
    );

    const foundMedia = [];
    mediaCollection.forEach((media) => {
      const resourcePath = `projects/${projectKey}/${media.resource_name}`;
      const url = `https://cdn.usechow.com/${resourcePath}`;
      foundMedia.push({ media, url });
    });

    return foundMedia;
  }

  async findOne(adminId: number, projectPhysicalName: string, mediaId: number) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    if (!mediaId)
      throw new BadRequestException(['media id must be present in the param']);

    const projectKey = projectDb.client.config.connection.database;

    const [media] = await projectDb(constants.database.tables.tenant.media)
      .select('*')
      .where({
        id: mediaId,
      });

    if (!media) throw new NotFoundException(['media not found']);

    const resourcePath = `projects/${projectKey}/${media.resource_name}`;

    return { media, url: `https://cdn.usechow.com/${resourcePath}` };
  }

  async create(
    adminId: number,
    projectPhysicalName: string,
    file: Express.Multer.File,
    createMediaDto: CreateMediaDto,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    if (!file) throw new BadRequestException(['file must be present']);

    const projectKey = projectDb.client.config.connection.database;

    const ts = new Date().getTime().toString(16);
    const resourceName = `${ts}-${file.originalname.replace(
      /[^a-zA-Z0-9_.]/g,
      '',
    )}`;

    let mediaInserted;
    try {
      const [mediaTypeMatched] = await this.databaseService
        .connection(constants.database.tables.main.media_types)
        .select('*')
        .where({ mimetype: file.mimetype });

      [mediaInserted] = await projectDb(constants.database.tables.tenant.media)
        .insert({
          name: createMediaDto.name,
          resource_name: resourceName,
          description: createMediaDto.description,
          media_type_id: mediaTypeMatched ? mediaTypeMatched.id : undefined,
        })
        .returning('*');
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException('Database error');
    }

    const resourcePath = `projects/${projectKey}/${resourceName}`;

    try {
      await this.uploadFile(file, resourcePath);
    } catch (error) {
      await projectDb(constants.database.tables.tenant.media)
        .del()
        .where({ id: mediaInserted.id });

      throw error;
    }

    return {
      media: mediaInserted,
      url: `https://cdn.usechow.com/${resourcePath}`,
    };
  }

  async update(
    adminId: number,
    projectPhysicalName: string,
    mediaId: number,
    updateMediaDto: UpdateMediaDto,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const projectKey = projectDb.client.config.connection.database;

    const [media] = await projectDb(constants.database.tables.tenant.media)
      .select('*')
      .where({
        id: mediaId,
      });

    if (!media) throw new NotFoundException(['media to be updated not found']);

    if (!updateMediaDto.name && !updateMediaDto.description)
      throw new BadRequestException(['one field must be provided at least']);

    let mediaUpdated;
    try {
      [mediaUpdated] = await projectDb(constants.database.tables.tenant.media)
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

    const resourcePath = `projects/${projectKey}/${mediaUpdated.resource_name}`;

    return {
      media: mediaUpdated,
      url: `https://cdn.usechow.com/${resourcePath}`,
    };
  }

  async remove(adminId: number, projectPhysicalName: string, mediaId: number) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [media] = await projectDb(
      constants.database.tables.tenant.media,
    ).where({
      id: mediaId,
    });

    if (!media) throw new NotFoundException(['media to be deleted not found']);

    const projectKey = projectDb.client.config.connection.database;

    const resourcePath = `projects/${projectKey}/${media.resource_name}`;

    try {
    await this.removeFile(resourcePath);
    } catch (error) {
      console.log(error);
      throw error;
    }

    await projectDb(constants.database.tables.tenant.media).del().where({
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
  async uploadFile(file: Express.Multer.File, path: string) {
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
  async removeFile(path: string) {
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

  private async listFiles(directoryPath?: string) {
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

  async removeProjectDirectory(projectKey: string) {
    const res = await this.listFiles(`projects/${projectKey}`);

    if (!res.Contents) return;

    const objects: ObjectIdentifier[] = [];
    res.Contents.forEach((content) => {
      const obj: ObjectIdentifier = { Key: content.Key };
      objects.push(obj);
    });

    console.log(objects);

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
}
