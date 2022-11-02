import { ForbiddenException, Injectable } from '@nestjs/common';
import constants from '../constants';
import { DatabaseService } from 'src/database/database.service';
import { CreateSectionDto } from './dto';

@Injectable()
export class SectionsService {
  constructor(private databaseService: DatabaseService) {}

  async create(
    projectId: number,
    createSectionDto: CreateSectionDto,
    adminId: number,
  ) {
    try {
      const [project] = await this.databaseService
        .connection(constants.database.tables.main.projects)
        .select('*')
        .join('project_admins', 'project_admins.project_id', 'projects.id')
        .where('project_admins.admin_id', adminId)
        .where('projects.id', projectId);

      console.log(project);

      if (!project) {
        throw new ForbiddenException();
      }

      //TODO connessione alla tabella sections del database del progetto e creare nuova section

      // await this.databaseService.connection(
      //   constants.database.tables + project.key +
      // ).
    } catch (error) {
      console.log({ error });

      throw error;
    }

    return;
  }
}
