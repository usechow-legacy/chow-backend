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

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [section] = await projectDb(constants.database.tables.tenant.sections)
      .select('*')
      .where({
        physical_name: createSectionDto.physical_name,
      });

    if (section)
      throw new ConflictException([
        'A section with the provided physical name already exists',
      ]);

    try {
      const [insertedSection] = await projectDb(
        constants.database.tables.tenant.sections,
      )
        .insert(createSectionDto)
        .returning('*');

      return insertedSection;
    } catch (error) {
      console.log({ error });

      throw new InternalServerErrorException(error);
    }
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

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [sectionExists] = await projectDb(
      constants.database.tables.tenant.sections,
    )
      .select('*')
      .where({ id: sectionId });

    if (!sectionExists) throw new NotFoundException(['Section Not Found']);

    try {
      const childModelsList = await projectDb(
        constants.database.tables.tenant.models,
      )
        .select('*')
        .where({ section_id: sectionId });

      await projectDb(constants.database.tables.tenant.model_fields)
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

      await projectDb.raw(dropTablesQuery);

      const deletedSection = await projectDb(
        constants.database.tables.tenant.sections,
      )
        .where({
          id: sectionId,
        })
        .del()
        .returning('*');

      return deletedSection;
    } catch (error) {
      console.log({ error });

      throw new InternalServerErrorException(error);
    }
  }
}
