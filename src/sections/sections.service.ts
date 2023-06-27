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

  /**
   * Finds all sections in a project
   *
   * @param projectPhysicalName Project Physical Name
   * @param adminId Admin id
   * @returns Array of sections with their models
   */
  async findAll(projectPhysicalName: string, adminId: number, type?: string) {
    if (!projectPhysicalName) {
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);
    }

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    try {
      const sections = await projectDb(
        constants.database.tables.tenant.sections,
      ).modify((queryBuilder) => {
        if (type) {
          queryBuilder.where({ section_for: type });
        }
      });

      const map = new Map();

      if (!type || type === 'model') {
        const models = await projectDb(constants.database.tables.tenant.models);
        models.forEach(
          (model) =>
            (map[model.section_id] = map[model.section_id]
              ? [...map[model.section_id], model]
              : [model]),
        );
      }

      if (!type || type === 'page') {
        const pages = await projectDb(constants.database.tables.tenant.pages);
        pages.forEach(
          (page) =>
            (map[page.section_id] = map[page.section_id]
              ? [...map[page.section_id], page]
              : [page]),
        );
      }

      const result = sections.map((section) => ({
        ...section,
        content: map[section.id],
      }));

      return result;
    } catch (error) {
      console.log({ error });
      throw new InternalServerErrorException(error);
    }
  }

  async create(
    projectPhysicalName: string,
    createSectionDto: CreateSectionDto,
    adminId: number,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    if (
      createSectionDto.section_for !== 'model' &&
      createSectionDto.section_for !== 'page'
    )
      throw new BadRequestException(["section_for must be 'model' or 'page'"]);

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
      let deletedSection;

      await projectDb.transaction(async (trx) => {
        const childModelsList = await trx(
          constants.database.tables.tenant.models,
        )
          .select('*')
          .where({ section_id: sectionId });

        await trx(constants.database.tables.tenant.model_fields)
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

        await trx.raw(dropTablesQuery);

        deletedSection = await trx(constants.database.tables.tenant.sections)
          .where({
            id: sectionId,
          })
          .del()
          .returning('*');
      });

      return deletedSection;
    } catch (error) {
      console.log({ error });
      throw new InternalServerErrorException(error);
    }
  }
}
