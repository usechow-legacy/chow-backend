import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import constants from '../constants';
import { CreateSectionDto } from './dto';
import { Knex } from 'knex';

@Injectable()
export class SectionsService {
  constructor() {}

  async findAll(connection: Knex, type?: string) {
    try {
      const sections = await connection(
        constants.database.tables.tenant.sections,
      ).modify((queryBuilder) => {
        if (type) {
          queryBuilder.where({ section_for: type });
        }
      });

      const map = new Map();

      if (!type || type === 'model') {
        const models = await connection(
          constants.database.tables.tenant.models,
        );
        models.forEach(
          (model) =>
            (map[model.section_id] = map[model.section_id]
              ? [...map[model.section_id], model]
              : [model]),
        );
      }

      if (!type || type === 'page') {
        const pages = await connection(constants.database.tables.tenant.pages);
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

  async create(connection: Knex, createSectionDto: CreateSectionDto) {
    if (
      createSectionDto.section_for !== 'model' &&
      createSectionDto.section_for !== 'page'
    )
      throw new BadRequestException(["section_for must be 'model' or 'page'"]);

    const [section] = await connection(
      constants.database.tables.tenant.sections,
    )
      .select('*')
      .where({
        physical_name: createSectionDto.physical_name,
      });

    if (section)
      throw new ConflictException([
        'A section with the provided physical name already exists',
      ]);

    try {
      const [insertedSection] = await connection(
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

  async remove(connection: Knex, sectionId: number) {
    const [sectionExists] = await connection(
      constants.database.tables.tenant.sections,
    )
      .select('*')
      .where({ id: sectionId });

    if (!sectionExists) throw new NotFoundException(['Section Not Found']);

    try {
      let deletedSection;

      await connection.transaction(async (trx) => {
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
