import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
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

      [section] = await this.databaseService
        .getTenant(project.id)(constants.database.tables.tenant.sections)
        .select('*')
        .where({
          physical_name: createSectionDto.physical_name,
        });
      if (section) throw new ConflictException();

      [section] = await this.databaseService
        .getTenant(project.id)(constants.database.tables.tenant.sections)
        .insert(createSectionDto)
        .returning('*');
    } catch (error) {
      console.log({ error });

      throw new InternalServerErrorException(error);
    }

    return section;
  }

  async remove(
    projectPhysicalName: string,
    sectionId: number,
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

      if (!project) throw new ForbiddenException();

      const connection = this.databaseService.getTenant(project.id);

      const [sectionExists] = await connection(
        constants.database.tables.tenant.sections,
      )
        .select('*')
        .where({ id: sectionId });

      if (!sectionExists) {
        throw new NotFoundException([
          'section with the provided id does not exist',
        ]);
      }

      const childModelsList = await connection(
        constants.database.tables.tenant.models,
      )
        .select('*')
        .where({ section_id: sectionId });

      await connection(constants.database.tables.tenant.model_fields)
        .delete()
        .whereIn(
          'model_id',
          childModelsList.map((model) => {
            return model.id;
          }),
        );

      const modelTablesNames = childModelsList.map((model) => {
        return `m_${model.physical_name}`;
      });

      let dropTablesQuery = ';';
      for (const tableName of modelTablesNames) {
        dropTablesQuery += `DROP TABLE "${tableName}";`;
      }

      await connection.raw(dropTablesQuery);

      await connection(constants.database.tables.tenant.sections)
        .delete()
        .where({
          id: sectionId,
        });
    } catch (error) {
      console.log({ error });

      throw new InternalServerErrorException(error);
    }
  }
}
