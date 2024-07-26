import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Knex } from 'knex';
import { Project } from 'src/projects/entities';
import constants from '../constants';
import { CreateSectionDto } from './dto';
import { SectionsRepository } from './sections.repository';

@Injectable()
export class SectionsService {
  constructor(private sectionsRepository: SectionsRepository) {}

  async findAll(project: string, type?: string) {
    try {
      // const sections = await connection
      //   .withSchema(project.physical_name)
      //   .from(constants.database.tables.tenant.sections)
      //   .modify((queryBuilder) => {
      //     if (type) {
      //       queryBuilder.where({ section_for: type });
      //     }
      //   });

      const sections = await this.sectionsRepository.findAll(project);

      // const map = new Map();

      // if (!type || type === 'model') {
      //   const models = await connection.withSchema(project.physical_name).from(constants.database.tables.tenant.models);
      //   models.forEach(
      //     (model) => (map[model.section_id] = map[model.section_id] ? [...map[model.section_id], model] : [model]),
      //   );
      // }

      // if (!type || type === 'page') {
      //   const pages = await connection.withSchema(project.physical_name).from(constants.database.tables.tenant.pages);
      //   pages.forEach(
      //     (page) => (map[page.section_id] = map[page.section_id] ? [...map[page.section_id], page] : [page]),
      //   );
      // }

      // const result = sections.map((section) => ({
      //   ...section,
      //   content: map[section.id],
      // }));

      return sections;
    } catch (error) {
      console.log({ error });
      throw new InternalServerErrorException(error);
    }
  }

  async create(connection: Knex, project: Project, createSectionDto: CreateSectionDto) {
    if (createSectionDto.section_for !== 'model' && createSectionDto.section_for !== 'page')
      throw new BadRequestException(["section_for must be 'model' or 'page'"]);

    const [section] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.sections)
      .select('*')
      .where({
        physical_name: createSectionDto.physical_name,
      });

    if (section) throw new ConflictException(['A section with the provided physical name already exists']);

    try {
      const [insertedSection] = await connection
        .withSchema(project.physical_name)
        .into(constants.database.tables.tenant.sections)
        .insert(createSectionDto)
        .returning('*');

      return insertedSection;
    } catch (error) {
      console.log({ error });

      throw new InternalServerErrorException(error);
    }
  }

  async remove(connection: Knex, project: Project, sectionId: number) {
    const [sectionExists] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.sections)
      .select('*')
      .where({ id: sectionId });

    if (!sectionExists) throw new NotFoundException(['Section Not Found']);

    try {
      let deletedSection;

      console.log(connection.from);

      await connection.transaction(async (trx) => {
        const childModelsList = await trx
          .withSchema(project.physical_name)
          .from(constants.database.tables.tenant.models)
          .select('*')
          .where({ section_id: sectionId });

        await trx
          .withSchema(project.physical_name)
          .from(constants.database.tables.tenant.model_fields)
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

        deletedSection = await trx
          .withSchema(project.physical_name)
          .from(constants.database.tables.tenant.sections)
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
