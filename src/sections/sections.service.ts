import {
  BadRequestException,
  ConflictException,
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

    let section;
    try {
      const [project] = await this.databaseService
        .connection(constants.database.tables.main.projects)
        .select('*')
        .join('project_admins', 'project_admins.project_id', 'projects.id')
        .where('project_admins.admin_id', adminId)
        .where('projects.physical_name', projectPhysicalName);

      if (!project) throw new ForbiddenException();

      // Checks if the physical name already exists
      [section] = await this.databaseService
        .getTenant(project.id)(constants.database.tables.tenant.sections)
        .select('*')
        .where({
          physical_name: createSectionDto.physical_name,
        });
      if (section) throw new ConflictException();
      ////////////////////////////////////////////

      [section] = await this.databaseService
        .getTenant(project.id)(constants.database.tables.tenant.sections)
        .insert(createSectionDto)
        .returning('*');
    } catch (error) {
      console.log({ error });

      throw error;
    }

    return section;
  }
}
