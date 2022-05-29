import { Injectable, NotFoundException } from '@nestjs/common';
import { isEmpty } from 'lodash';
import { DatabaseService } from '../database/database.service';
import { v4 } from 'uuid';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Project } from './entities/project.entity';

@Injectable()
export class ProjectsService {
  constructor(private databaseService: DatabaseService) {}

  async create(createProjectDto: CreateProjectDto) {
    // Validare i dati
    // creare un nuovo progetto nella tabella
    // aggiungere la relazione tra utente e progetto
    // creare un nuovo database <project_db>
    // creare le tabelle base nel nuovo database

    try {
      const databaseName = v4();

      // Aggiungo il nuovo progetto
      // TODO: aggiungere il nome del database creato nella riga
      // modificare il nome del database con un id univoco dato che il nome può cambiare
      const createdProject = await this.databaseService
        .connection('projects')
        .insert({
          physical_name: createProjectDto.physical_name,
          logical_name: createProjectDto.logical_name,
          database_name: databaseName,
        })
        .returning('*');

      console.log({
        project_id: createdProject[0].id,
        admin_id: createProjectDto.admin_id,
      });

      // Aggiungo la relazione tra tenant e admin
      const createdRelation = await this.databaseService
        .connection('project_admins')
        .insert({
          project_id: createdProject[0].id,
          admin_id: createProjectDto.admin_id,
        })
        .returning('*');

      this.databaseService.createProjectDatabase(databaseName);

      return { project: createdProject, relation: createdRelation };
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

  update(id: number, updateProjectDto: UpdateProjectDto) {
    return `This action updates a #${id} project`;
  }

  async remove(id: number) {
    try {
      const foundProject: Project[] = await this.databaseService
        .connection('projects')
        .where({ id });
      const project = foundProject[0];

      // drops projects database
      this.databaseService.removeProjectDatabase(project.database_name);

      // removes admins relation to the project
      await this.databaseService
        .connection('project_admins')
        .delete()
        .where({ project_id: id });

      // removes the project
      await this.databaseService.connection('projects').delete().where({ id });

      return;
    } catch (error) {
      console.log({ error });

      throw error;
    }
  }
}
