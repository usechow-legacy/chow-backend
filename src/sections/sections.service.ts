import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import constants from '../constants';
import { DatabaseService } from 'src/database/database.service';
import { CreateSectionDto } from './dto';

@Injectable()
export class SectionsService {
  constructor(private databaseService: DatabaseService) {}

  async create(
    projectPhysicalName: string,
    createSectionDto: CreateSectionDto,
    adminId: number,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);
    try {
      const [project] = await this.databaseService
        .connection(constants.database.tables.main.projects)
        .select('*')
        .join('project_admins', 'project_admins.project_id', 'projects.id')
        .where('project_admins.admin_id', adminId)
        .where('projects.physical_name', projectPhysicalName);

      console.log(project);

      if (!project) {
        throw new ForbiddenException();
      }

      //TODO connessione alla tabella sections del database del progetto e creare nuova section
      await this.databaseService
        .getTenant(project.id)(constants.database.tables.tenant.sections)
        .insert(createSectionDto);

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
