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

      const [createdProject]: Project[] = await this.databaseService
        .connection(constants.database.tables.main.projects)
        .insert({
          physical_name: createProjectDto.physical_name,
          logical_name: createProjectDto.logical_name,
          key: databaseName,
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

      const ext = logo.originalname.split('.').at(-1);
      const path = `logos/${databaseName}.${ext}`;

      await this.databaseService
        .connection(constants.database.tables.main.images)
        .insert({
          project_id: createdProject.id,
          ext: ext,
        });

      if (!this.mediaService.fileUpload(logo, path)) {
        throw new InternalServerErrorException('Unknow error!');
      }

      return createdProject;
    } catch (error) {
      console.log({ error });

      throw error;
    }
  }

  async findAll(adminId: number) {
    const projectsList = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .select('projects.*')
      .join('project_admins', 'project_admins.project_id', 'projects.id')
      .where('project_admins.admin_id', adminId);

    // TODO: Add project logo url

    const projects: object[] = [];

    for (const p of projectsList) {
      const adminsList = await this.databaseService
        .connection<Admin>(constants.database.tables.main.admins)
        .select('admins.id', 'admins.firstname', 'admins.lastname')
        .join('project_admins', 'project_admins.admin_id', 'admins.id')
        .where('project_admins.project_id', p.id);

      const [ext] = await this.databaseService
        .connection(constants.database.tables.main.images)
        .select('ext')
        .where('project_id', p.id);

      // TODO add admin propic url
      const project = {
        id: p.id,
        logical_name: p.logical_name,
        physical_name: p.physical_name,
        logo: `https://cdn.usechow.com/logos/${p.key}.${ext.ext}`,
        admins: adminsList,
      };

      projects.push(project);
    }

    return projects;
  }

  /**
   * Finds the project with the passed id.
   *
   * @param id The project id
   * @returns The found project
   */
  async findOne(id: number) {
    const [projectQueryResult] = await this.databaseService
      .connection<Project>('projects')
      .where({ id });

    const adminsList = await this.databaseService
      .connection<Admin>(constants.database.tables.main.admins)
      .select('admins.id', 'admins.firstname', 'admins.lastname')
      .join('project_admins', 'project_admins.admin_id', 'admins.id')
      .where('project_admins.project_id', projectQueryResult.id);

    if (!projectQueryResult) {
      throw new NotFoundException();
    }

    const [ext] = await this.databaseService
      .connection(constants.database.tables.main.images)
      .select('ext')
      .where('project_id', projectQueryResult.id);

    const project = {
      id: projectQueryResult.id,
      logical_name: projectQueryResult.logical_name,
      physical_name: projectQueryResult.physical_name,
      logo: `https://cdn.usechow.com/logos/${projectQueryResult.key}.${ext.ext}`,
      admins: adminsList,
    };

    return project;
  }

  /**
   * Updates a project by id, at least one property must be updated.
   *
   * @param id The project id
   * @param updateProjectDto Update data
   * @returns Updated project
   */
  async update(id: number, updateProjectDto: UpdateProjectDto) {
    const updatedProject = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .where({ id })
      .update(updateProjectDto)
      .returning('*');

    return updatedProject[0];
  }

  /**
   * Deletes a project.
   *
   * @param id The project id
   * @returns No content
   */
  async remove(id: number) {
    // drops projects database
    if (!this.databaseService.removeProjectDatabase(id)) {
      throw new InternalServerErrorException(
        'Could not delete the project! Retry later...',
      );
    }

    // removes admins relation to the project
    await this.databaseService
      .connection(constants.database.tables.main.project_admins)
      .delete()
      .where({ project_id: id });

    // removes the project
    await this.databaseService
      .connection(constants.database.tables.main.projects)
      .delete()
      .where({ id });
  }
}
