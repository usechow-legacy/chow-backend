import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { File } from '@nest-lab/fastify-multer';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';
import type { Admin } from 'src/admins/entities';
import { MailService } from 'src/mail/mail.service';
import { MediaService } from 'src/media/media.service';
import { PaymentsService } from 'src/payments/payments.service';
import { APIKey, ApiKeyType } from 'src/settings/entities';
import { SettingsService } from 'src/settings/settings.service';
import { v4 } from 'uuid';
import constants from '../constants';
import { DatabaseService } from '../database/database.service';
import type { AcceptInviteDto, InviteDto } from './dto';
import type { CreateProjectDto } from './dto/create-project.dto';
import type { UpdateProjectDto } from './dto/update-project.dto';
import type { Project } from './entities/project.entity';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly configService: ConfigService,
    private databaseService: DatabaseService,
    private readonly paymentsService: PaymentsService,
    private mediaService: MediaService,
    private readonly mailService: MailService,
    private readonly settingsService: SettingsService,
    @InjectPinoLogger(ProjectsService.name)
    private readonly logger: PinoLogger,
  ) {}

  /**
   * Creates a new project.
   *
   * @param createProjectDto Project data
   * @returns The created project
   */
  async create(createProjectDto: CreateProjectDto, admin: Admin) {
    this.logger.info({
      action: 'create',
      message: 'creating project',
      data: { createProjectDto, admin: admin.id },
    });

    const [project] = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .where({ physical_name: createProjectDto.physical_name });

    if (project) {
      this.logger.info({
        action: 'create',
        message: 'project already exists',
        data: { createProjectDto, admin: admin.id },
      });
      throw new ConflictException();
    }

    try {
      const ts = new Date().getTime().toString(16);
      const filename = `${ts}-${createProjectDto.file_name}`;
      const path = `logos/${filename}`;
      const schemaCreated = await this.databaseService.createProjectSchema(createProjectDto.physical_name);

      if (!schemaCreated) {
        this.logger.error({
          action: 'create',
          message: 'schema not created',
          data: { createProjectDto, admin: admin.id },
        });
        throw new InternalServerErrorException('Could not create the project! Retry later...');
      }

      const url = await this.mediaService.getPresignedUrl(
        new PutObjectCommand({
          Bucket: this.configService.get<string>('spaces.bucket'),
          Key: `logos/${filename}`,
          ACL: 'public-read',
        }),
      );

      const [createdLogo] = await this.databaseService
        .connection(constants.database.tables.main.logos)
        .insert({
          name: filename.split('-').slice(1).join(''),
          path,
        })
        .returning('*');

      const payment = await this.paymentsService.createSubscription(
        createProjectDto.physical_name,
        createProjectDto.product,
        admin.email,
      );

      if (!payment.success) {
        this.logger.error({
          action: 'create',
          message: 'payment not created',
          data: { createProjectDto, admin: admin.id },
        });
        throw new InternalServerErrorException('Could not create the project! Retry later...');
      }

      const [createdProject]: Project[] = await this.databaseService
        .connection(constants.database.tables.main.projects)
        .insert({
          physical_name: createProjectDto.physical_name,
          logical_name: createProjectDto.logical_name,
          logo_id: createdLogo.id,
          active: createProjectDto.product === 'free',
          stripe_customer_id: createProjectDto.product === 'free' ? '' : payment.data.customer,
        })
        .returning('*');

      await this.databaseService.connection(constants.database.tables.main.project_admins).insert({
        project_id: createdProject.id,
        admin_id: admin.id,
      });

      const payload: { project_id: number; project_name: string } = {
        project_id: createdProject.id,
        project_name: createdProject.physical_name,
      };

      const api_key_obj = APIKey.create(payload);
      const api_key = APIKey.encode(api_key_obj);

      await this.databaseService.connection(constants.database.tables.main.api_keys).insert({
        api_key,
        project_id: createdProject.id,
        type: ApiKeyType.SYSTEM,
        name: 'system',
        description: 'system api key',
      });

      return { logo_url: url, stripe_url: payment.data.url };
    } catch (error) {
      this.logger.error({
        action: 'create',
        message: 'creating project',
        data: { createProjectDto, admin: admin.id },
        error,
      });

      throw error;
    }
  }

  async activateProject(sessionId: string) {
    try {
      const customer = await this.paymentsService.getCustomerBySessionId(sessionId);

      const [activatedProject] = await this.databaseService
        .connection(constants.database.tables.main.projects)
        .where({ stripe_customer_id: customer })
        .update({
          active: true,
        })
        .returning('*');

      if (!activatedProject) {
        throw new NotFoundException('Project not found');
      }

      return activatedProject;
    } catch (error) {
      this.logger.error({
        action: 'activateProject',
        message: 'activating project',
        data: { sessionId },
        error,
      });
      throw new InternalServerErrorException('Could not activate the project! Retry later...');
    }
  }

  async findAll(adminId: number) {
    const projectsList = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .select('projects.*')
      .join(constants.database.tables.main.project_admins, 'project_admins.project_id', 'projects.id')
      .where('project_admins.admin_id', adminId);

    // for (const p of projectsList) {
    const promises = projectsList.map(async (p) => {
      const adminsList = await this.databaseService
        .connection<Admin>(constants.database.tables.main.admins)
        .select('admins.id', 'admins.firstname', 'admins.lastname', 'admins.email')
        .join(constants.database.tables.main.project_admins, 'project_admins.admin_id', 'admins.id')
        .where('project_admins.project_id', p.id);

      const [logo] = await this.databaseService
        .connection(constants.database.tables.main.logos)
        .select('logos.*')
        .join(constants.database.tables.main.projects, 'projects.logo_id', 'logos.id')
        .where('projects.id', p.id);

      // TODO: add admin propic url
      const project = {
        id: p.id,
        logical_name: p.logical_name,
        physical_name: p.physical_name,
        logo: {
          ...logo,
          path: await this.mediaService.getPresignedUrl(
            new GetObjectCommand({
              Bucket: this.configService.get<string>('spaces.bucket'),
              Key: logo.path,
            }),
          ),
        },
        admins: adminsList,
        active: p.active,
      };

      return project;
    });

    return Promise.all(promises);
  }

  async findOne(projectPhysicalName: string) {
    const [projectQueryResult] = await this.databaseService
      .connection<Project>(constants.database.tables.main.projects)
      .where({ physical_name: projectPhysicalName });

    if (!projectQueryResult) {
      throw new NotFoundException(['project not found']);
    }

    const adminsList = await this.databaseService
      .connection<Admin>(constants.database.tables.main.admins)
      .select('admins.id', 'admins.firstname', 'admins.lastname')
      .join(constants.database.tables.main.project_admins, 'project_admins.admin_id', 'admins.id')
      .where('project_admins.project_id', projectQueryResult.id);

    const [logo] = await this.databaseService
      .connection(constants.database.tables.main.logos)
      .select('logos.*')
      .join(constants.database.tables.main.projects, 'projects.logo_id', 'logos.id')
      .where('projects.id', projectQueryResult.id);

    const project = {
      id: projectQueryResult.id,
      logical_name: projectQueryResult.logical_name,
      physical_name: projectQueryResult.physical_name,
      logo: { ...logo, path: `https://cdn.usechow.com/${logo.path}` },
      admins: adminsList,
      active: projectQueryResult.active,
    };

    const [system_api_key] = await this.databaseService.connection(constants.database.tables.main.api_keys).where({
      project_id: project.id,
      type: ApiKeyType.SYSTEM,
    });

    return {
      ...project,
      api_key: system_api_key.api_key,
      logo: {
        ...logo,
        path: await this.mediaService.getPresignedUrl(
          new GetObjectCommand({
            Bucket: this.configService.get<string>('spaces.bucket'),
            Key: logo.path,
          }),
        ),
      },
    };
  }

  async update(projectPhysicalName: string, updateProjectDto: UpdateProjectDto) {
    const [updatedProject] = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .where({ physical_name: projectPhysicalName })
      .update(updateProjectDto)
      .returning('*');

    const [oldLogo] = await this.databaseService
      .connection(constants.database.tables.main.logos)
      .select('*')
      .where({ id: updatedProject.logo_id });

    let path = oldLogo.path;
    let url = oldLogo.path;
    if (updateProjectDto.file_name) {
      const ts = new Date().getTime().toString(16);
      const filename = `${ts}-${updateProjectDto.file_name}`;
      path = `logos/${filename}`;

      url = await this.mediaService.getPresignedUrl(
        new PutObjectCommand({
          Bucket: this.configService.get<string>('spaces.bucket'),
          Key: `logos/${filename}`,
          ACL: 'public-read',
        }),
      );

      if (oldLogo) {
        await this.mediaService.CDNremoveFile(oldLogo.path);

        await this.databaseService
          .connection(constants.database.tables.main.logos)
          .where({ id: oldLogo.id })
          .update({
            name: filename.split('-').slice(1).join(''),
            path,
          });
      } else {
        await this.databaseService.connection(constants.database.tables.main.logos).insert({
          name: filename.split('-').slice(1).join(''),
          path,
        });
      }
    }

    const project = {
      id: updatedProject.id,
      logical_name: updatedProject.logical_name,
      physical_name: updatedProject.physical_name,
      logo: url,
    };

    return project;
  }

  async updateLogo(projectPhysicalName: string, file: File) {
    try {
      this.logger.info({ message: 'projects.service, updateLogo', data: { projectPhysicalName, file } });

      const project = await this.databaseService
        .connection(constants.database.tables.main.projects)
        .join('logos', 'projects.logo_id', 'logos.id')
        .where({ physical_name: projectPhysicalName })
        .select('logos.id as old_logo_id', 'logos.path as old_logo_path')
        .first();

      if (!project) return new NotFoundException(['project not found']);
      const newLogoName = this.mediaService._generateFileKey(projectPhysicalName);
      const presignedUrl = await this.mediaService.getPresignedUrl(
        new PutObjectCommand({
          Bucket: this.configService.get<string>('spaces.bucket'),
          Key: `logos/${newLogoName}`,
          ACL: 'public-read',
        }),
      );

      if (!presignedUrl) return new InternalServerErrorException();

      const [newLogo] = await this.databaseService
        .connection(constants.database.tables.main.logos)
        .insert({
          name: newLogoName,
          path: `logos/${newLogoName}`,
        })
        .returning('*');

      await this.databaseService
        .connection(constants.database.tables.main.projects)
        .update({
          logo_id: newLogo.id,
        })
        .where({ physical_name: projectPhysicalName })
        .returning('*');

      await this.mediaService.CDNremoveFile(project.old_logo_path);
      await this.databaseService
        .connection(constants.database.tables.main.logos)
        .delete()
        .where({ id: project.old_logo_id });

      return { url: presignedUrl };
    } catch (error) {
      console.log(error);
      this.logger.error({ message: 'projects.service, updateLogo', error: error.message, stack: error.stack });
      throw new InternalServerErrorException();
    }
  }

  async remove(projectPhysicalName: string) {
    const [projectFound] = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .where({ physical_name: projectPhysicalName });

    if (!projectFound) throw new NotFoundException(['project not found']);

    const id = projectFound.id;

    // drops projects database
    if (!this.databaseService.removeProjectDatabase(id)) {
      throw new InternalServerErrorException('Could not delete the project! Retry later...');
    }

    // removes admins relation to the project
    await this.databaseService
      .connection(constants.database.tables.main.project_admins)
      .del()
      .where({ project_id: id });

    // removes the project
    const [project] = await this.databaseService
      .connection<Project>(constants.database.tables.main.projects)
      .del()
      .where({ id })
      .returning('*');

    // removes logo
    const [logo] = await this.databaseService
      .connection(constants.database.tables.main.logos)
      .del()
      .where({ id: project.logo_id })
      .returning('*');

    await this.mediaService.CDNremoveFile(logo.path);
  }

  async invite(projectPhysicalName: string, inviteDto: InviteDto, admin: Admin) {
    const [project] = await this.databaseService
      .connection<Project>(constants.database.tables.main.projects)
      .where({ physical_name: projectPhysicalName });

    if (!project) throw new NotFoundException(['project not found']);

    const [isAlreadyInvited] = await this.databaseService.connection(constants.database.tables.main.invites).where({
      receiver_email: inviteDto.receiver_email,
      project_id: +project.id,
    });

    if (isAlreadyInvited) throw new ConflictException('The user has already been invited');

    const [hasAlreadyJoined] = await this.databaseService
      .connection(constants.database.tables.main.project_admins)
      .join(constants.database.tables.main.admins, 'admins.id', 'project_admins.admin_id')
      .where({ project_id: +project.id })
      .where('admins.email', inviteDto.receiver_email);

    if (hasAlreadyJoined) throw new ConflictException('The user to be invited is already part of the project');

    const token = v4();

    try {
      await this.databaseService.connection(constants.database.tables.main.invites).insert({
        token,
        receiver_email: inviteDto.receiver_email,
        sender_id: +admin.id,
        project_id: +project.id,
      });
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException();
    }

    // formatta la stringa in minuscolo mettendo le maiuscole solo all'iniziale di ogni parola (es: "maRio roSsI" -> "Mario Rossi")
    const senderFullName = `${admin.firstname} ${admin.lastname}`.replace(
      /(^\w|\s\w)(\S*)/g,
      (_, m1, m2) => m1.toUpperCase() + m2.toLowerCase(),
    );

    const message = `<h3> ${senderFullName} invited you to join a project.</h3> <br> Click <a href="https://www.${this.configService.get<string>(
      'app_url',
    )}/join?token=${token}" target="_blank" > here </a>
      to accept the invitation or copy and paste the following link into your browser search bar:
      https://www.${this.configService.get<string>('app_url')}/join?token=${token}`;

    this.mailService.sendMail(inviteDto.receiver_email, 'ChowCMS - Join a project', message);
  }

  async acceptInvite(acceptInviteDto: AcceptInviteDto, admin: Admin) {
    const { token } = acceptInviteDto;

    const [invite] = await this.databaseService
      .connection(constants.database.tables.main.invites)
      .where({ token, receiver_email: admin.email });

    if (!invite) throw new ForbiddenException('invalid token or account');

    try {
      await this.databaseService.connection.transaction(async (trx) => {
        await trx(constants.database.tables.main.project_admins).insert({
          admin_id: +admin.id,
          project_id: +invite.project_id,
        });

        await trx(constants.database.tables.main.invites).del().where({ id: +invite.id });
      });
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException();
    }

    // formatta la stringa in minuscolo mettendo le maiuscole solo all'iniziale di ogni parola (es: "maRio roSsI" -> "Mario Rossi")
    const adminFullName = `${admin.firstname} ${admin.lastname}`.replace(
      /(^\w|\s\w)(\S*)/g,
      (_, m1, m2) => m1.toUpperCase() + m2.toLowerCase(),
    );

    const message = `<h3>Accepted the invitation to join a project.</h3><br> Dear ${adminFullName}, you have just accepted the invitation to join a new project.`;

    this.mailService.sendMail(admin.email, 'ChowCMS - Invitation accepted', message);
  }

  async findAdmins(projectPhysicalName: string) {
    const [project] = await this.databaseService
      .connection<Project>(constants.database.tables.main.projects)
      .where({ physical_name: projectPhysicalName });

    if (!project) throw new NotFoundException(['project not found']);

    const admins = await this.databaseService
      .connection<Admin>(constants.database.tables.main.admins)
      .select(
        'admins.id',
        'admins.firstname',
        'admins.lastname',
        'admins.email',
        'admins.created_at',
        'admins.updated_at',
      )
      .join(constants.database.tables.main.project_admins, 'project_admins.admin_id', 'admins.id')
      .where('project_admins.project_id', project.id);

    return admins;
  }
}
