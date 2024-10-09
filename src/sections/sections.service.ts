import { ConflictException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { DatabaseService } from 'src/database/database.service';
import { Project } from 'src/projects/entities';
import constants from '../constants';
import { CreateSectionDto } from './dto';
import { UpdateSectionDto } from './dto/update-section.dto';

@Injectable()
export class SectionsService {
  constructor(
    private databaseService: DatabaseService,
    @InjectPinoLogger(SectionsService.name)
    private readonly logger: PinoLogger,
  ) {}

  async findAll(project: Project, type?: string) {
    try {
      const sections = await this.databaseService.connection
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
        const models = await this.databaseService.connection
          .withSchema(project.physical_name)
          .from(constants.database.tables.tenant.models);
        models.forEach(
          (model) => (map[model.section_id] = map[model.section_id] ? [...map[model.section_id], model] : [model]),
        );
      }

      if (!type || type === 'page') {
        const pages = await this.databaseService.connection
          .withSchema(project.physical_name)
          .from(constants.database.tables.tenant.pages);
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
      throw new InternalServerErrorException({
        input: { project, type },
        error: { message: error.message, stack: error.stack },
      });
    }
  }

  async create(project: Project, createSectionDto: CreateSectionDto) {
    const [section] = await this.databaseService.connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.sections)
      .select('*')
      .where({
        physical_name: createSectionDto.physical_name,
      });

    if (section) throw new ConflictException(['A section with the provided physical name already exists']);

    try {
      const [insertedSection] = await this.databaseService.connection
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

      throw new InternalServerErrorException({
        input: { project, dto: createSectionDto },
        error: { message: error.message, stack: error.stack },
      });
    }
  }

  async update(project: Project, id: number, updateSectionDto: UpdateSectionDto) {
    try {
      const [section] = await this.databaseService.connection
        .withSchema(project.physical_name)
        .from('sections')
        .where({ id });
      if (!section) throw new NotFoundException(['Section Not Found']);

      const [updatedSection] = await this.databaseService.connection
        .withSchema(project.physical_name)
        .into('sections')
        .update(updateSectionDto)
        .where({ id })
        .returning('*');

      return updatedSection;
    } catch (error) {
      throw new InternalServerErrorException({
        input: { project, id, dto: updateSectionDto },
        error: { message: error.message, stack: error.stack },
      });
    }
  }

  async remove(project: Project, sectionId: number) {
    const [sectionExists] = await this.databaseService.connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.sections)
      .select('*')
      .where({ id: sectionId });

    if (!sectionExists)
      throw new NotFoundException({
        message: 'Section not found',
        input: { project, id: sectionId },
      });

    try {
      let deletedSection;

      await this.databaseService.connection.transaction(async (trx) => {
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
      throw new InternalServerErrorException({
        message: 'Failed ro rmeove section',
        data: { project, id: sectionId, error: { message: error.message, stack: error.stack } },
      });
    }
  }
}
