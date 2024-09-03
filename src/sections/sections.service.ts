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
import { Project } from 'src/projects/entities';
import { UpdateSectionDto } from './dto/update-section.dto';
import { DatabaseService } from 'src/database/database.service';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

@Injectable()
export class SectionsService {
  constructor(
    private databaseService: DatabaseService,
    @InjectPinoLogger(SectionsService.name)
    private readonly logger: PinoLogger,
  ) {}

  async findAll(connection: Knex, project: Project, type?: string) {
    try {
      const sections = await connection
        .withSchema(project.physical_name)
        .from(constants.database.tables.tenant.sections)
        .modify((queryBuilder) => {
          if (type) {
            queryBuilder.where({ section_for: type });
          }
        })
        .orderBy('id');

      const map = new Map();

      if (!type || type === 'model') {
        const models = await connection.withSchema(project.physical_name).from(constants.database.tables.tenant.models);
        models.forEach(
          (model) => (map[model.section_id] = map[model.section_id] ? [...map[model.section_id], model] : [model]),
        );
      }

      if (!type || type === 'page') {
        const pages = await connection.withSchema(project.physical_name).from(constants.database.tables.tenant.pages);
        pages.forEach(
          (page) => (map[page.section_id] = map[page.section_id] ? [...map[page.section_id], page] : [page]),
        );
      }

      const result = sections.map((section) => ({
        ...section,
        models: map[section.id],
      }));

      return result;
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
      this.logger.error({
        context: 'sections.service, create',
        message: 'Failed to create section',
        data: { createSectionDto, error },
      });

      throw new InternalServerErrorException(error);
    }
  }

  async update(project: Project, id: number, updateSectionDto: UpdateSectionDto) {
    try {
      this.logger.info({
        context: 'sections.service, update',
        message: `Updating section with id: ${id}`,
        data: { project, id, updateSectionDto },
      });

      const [section] = await this.databaseService.connection
        .withSchema(project.physical_name)
        .from('sections')
        .where({ id });
      if (!section) throw new NotFoundException(['Section Not Found']);
      this.logger.info({
        context: 'sections.service, update',
        message: `Found section with id: ${id}`,
        data: { id, section },
      });

      const updatedSection = await this.databaseService.connection
        .withSchema(project.physical_name)
        .into('sections')
        .update(updateSectionDto)
        .where({ id })
        .returning('*');

      this.logger.info({
        context: 'sections.service, update',
        message: `Updated section with id: ${id}`,
        data: { id, updatedSection },
      });

      return updatedSection;
    } catch (error) {
      return new InternalServerErrorException(error);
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
