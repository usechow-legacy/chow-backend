import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { v4 } from 'uuid';
import { DatabaseService } from '../database/database.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Project } from './entities/project.entity';
import constants from '../constants';
import { Admin } from 'src/admins/entities';
import { MediaService } from 'src/media/media.service';
import { APIKey, ApiKeyType } from 'src/settings/entities';

@Injectable()
export class ProjectsService {
  constructor(
    private databaseService: DatabaseService,
    private mediaService: MediaService,
  ) {}

  /**
   * Creates a new project.
   *
   * @param createProjectDto Project data
   * @returns The created project
   */
  async create(
    logo: Express.Multer.File,
    createProjectDto: CreateProjectDto,
    adminId: number,
  ) {
    if (!logo) throw new BadRequestException(['logo must be present']);

    if (!logo.mimetype.includes('image')) {
      throw new BadRequestException(['logo must be an image']);
    }

    const [project] = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .where({ physical_name: createProjectDto.physical_name });

    if (project) {
      throw new ConflictException();
    }

    try {
      const databaseName = v4();

      const ts = new Date().getTime().toString(16);
      const filename = `${ts}-${logo.originalname}`;
      const path = `logos/${filename}`;

      await this.mediaService.CDNuploadFile(logo, path);

      const [createdLogo] = await this.databaseService
        .connection(constants.database.tables.main.logos)
        .insert({
          name: filename.split('-').slice(1).join(''),
          path,
        })
        .returning('*');

      const [createdProject]: Project[] = await this.databaseService
        .connection(constants.database.tables.main.projects)
        .insert({
          physical_name: createProjectDto.physical_name,
          logical_name: createProjectDto.logical_name,
          key: databaseName,
          logo_id: createdLogo.id,
        })
        .returning('*');

      await this.databaseService
        .connection(constants.database.tables.main.project_admins)
        .insert({
          project_id: createdProject.id,
          admin_id: adminId,
        });

      this.databaseService.createProjectDatabase(
        createdProject.id,
        databaseName,
      );

      const payload: any = {
        project_id: createdProject.id,
        project_name: createdProject.physical_name,
      };

      const api_key_obj = APIKey.create(payload);
      const api_key = APIKey.encode(api_key_obj);

      await this.databaseService
        .connection(constants.database.tables.main.api_keys)
        .insert({
          api_key,
          project_id: createdProject.id,
          type: ApiKeyType.SYSTEM,
        });

      return { ...createdProject, api_key };
    } catch (error) {
      console.log({ error });

      throw error;
    }
  }

  async findAll(adminId: number) {
    const projectsList = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .select('projects.*')
      .join(
        constants.database.tables.main.project_admins,
        'project_admins.project_id',
        'projects.id',
      )
      .where('project_admins.admin_id', adminId);

    const projects: object[] = [];

    for (const p of projectsList) {
      const adminsList = await this.databaseService
        .connection<Admin>(constants.database.tables.main.admins)
        .select('admins.id', 'admins.firstname', 'admins.lastname')
        .join(
          constants.database.tables.main.project_admins,
          'project_admins.admin_id',
          'admins.id',
        )
        .where('project_admins.project_id', p.id);

      const [logo] = await this.databaseService
        .connection(constants.database.tables.main.logos)
        .select('logos.*')
        .join(
          constants.database.tables.main.projects,
          'projects.logo_id',
          'logos.id',
        )
        .where('projects.id', p.id);

      // TODO add admin propic url
      const project = {
        id: p.id,
        logical_name: p.logical_name,
        physical_name: p.physical_name,
        logo: { ...logo, path: `https://cdn.usechow.com/${logo.path}` },
        admins: adminsList,
      };

      projects.push(project);
    }

    return projects;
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
      .join(
        constants.database.tables.main.project_admins,
        'project_admins.admin_id',
        'admins.id',
      )
      .where('project_admins.project_id', projectQueryResult.id);

    const [logo] = await this.databaseService
      .connection(constants.database.tables.main.logos)
      .select('logos.*')
      .join(
        constants.database.tables.main.projects,
        'projects.logo_id',
        'logos.id',
      )
      .where('projects.id', projectQueryResult.id);

    const project = {
      id: projectQueryResult.id,
      logical_name: projectQueryResult.logical_name,
      physical_name: projectQueryResult.physical_name,
      logo: { ...logo, path: `https://cdn.usechow.com/${logo.path}` },
      admins: adminsList,
    };

    const [system_api_key] = await this.databaseService
      .connection(constants.database.tables.main.api_keys)
      .where({
        project_id: project.id,
        type: ApiKeyType.SYSTEM,
      });

    return { ...project, api_key: system_api_key.api_key };
  }

  async update(
    projectPhysicalName: string,
    updateProjectDto: UpdateProjectDto,
    logo: Express.Multer.File,
  ) {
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
    if (logo) {
      const ts = new Date().getTime().toString(16);
      const filename = `${ts}-${logo.originalname}`;
      path = `logos/${filename}`;

      await this.mediaService.CDNuploadFile(logo, path);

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
        await this.databaseService
          .connection(constants.database.tables.main.logos)
          .insert({
            name: filename.split('-').slice(1).join(''),
            path,
          });
      }
    }

    const project = {
      id: updatedProject.id,
      logical_name: updatedProject.logical_name,
      physical_name: updatedProject.physical_name,
      logo: `https://cdn.usechow.com/${path}`,
    };

    return project;
  }

  async remove(projectPhysicalName: string) {
    const [projectFound] = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .where({ physical_name: projectPhysicalName });

    if (!projectFound) throw new NotFoundException(['project not found']);

    const id = projectFound.id;

    // drops projects database
    if (!this.databaseService.removeProjectDatabase(id)) {
      throw new InternalServerErrorException(
        'Could not delete the project! Retry later...',
      );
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
}
