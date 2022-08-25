import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { isEmpty } from 'lodash';
import { v4 } from 'uuid';
import { DatabaseService } from '../database/database.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Project } from './entities/project.entity';
import constants from '../constants';

@Injectable()
export class ProjectsService {
  constructor(private databaseService: DatabaseService) {}

  /**
   * Creates a new project.
   *
   * @param createProjectDto Project data
   * @returns The created project
   */
  async create(createProjectDto: CreateProjectDto) {
    const project = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .where({ physical_name: createProjectDto.physical_name });

    if (project.length > 0) {
      throw new ConflictException();
    }

    try {
      const databaseName = v4();

      const [createdProject]: Project[] = await this.databaseService
        .connection(constants.database.tables.main.projects)
        .insert({
          physical_name: createProjectDto.physical_name,
          logical_name: createProjectDto.logical_name,
          database_name: databaseName,
        })
        .returning('*');

      await this.databaseService
        .connection(constants.database.tables.main.project_admins)
        .insert({
          project_id: createdProject.id,
          admin_id: createProjectDto.admin_id,
        })
        .returning('*');

      this.databaseService.createProjectDatabase(
        createdProject.id,
        databaseName,
      );

      return createdProject;
    } catch (error) {
      console.log({ error });

      throw error;
    }
  }

  /**
   * Finds the project with the passed id.
   *
   * @param id The project id
   * @returns The found project
   */
  async findOne(id: number) {
    const projectQueryResult = await this.databaseService
      .connection<Project>('projects')
      .where({ id });

    if (isEmpty(projectQueryResult[0])) {
      throw new NotFoundException();
    }
    const project = new Project({ ...projectQueryResult[0] });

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
    const [project] = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .where({ id });

    try {
      // drops projects database
      this.databaseService.removeProjectDatabase(
        project.id,
        project.database_name,
      );
    } catch (error) {
      console.log({ error });
      throw new InternalServerErrorException('Error during database drop');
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

    return;
  }
}
