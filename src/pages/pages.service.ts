import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Knex } from 'knex';
import constants from 'src/constants';
import { validateMediaFieldIds } from 'src/content/content.utils';
import { DatabaseService } from 'src/database/database.service';
import { getFieldTypeById } from '../constants/fieldTypes';
import { CreateFieldDto, CreatePageInput, UpdateFieldDto, UpdatePageDto } from './dto';
import { Project } from 'src/projects/entities';

@Injectable()
export class PagesService {
  constructor(private readonly databaseService: DatabaseService) {}

  async findAll(project: string) {
    try {
      return this.databaseService.connection.withSchema(project).from('pages').select('*');
    } catch (error) {
      throw new InternalServerErrorException({
        message: 'Error fetching pages',
        project,
        error: { message: error.message, stack: error.stack },
      });
    }
  }

  async findOne(project: string, pagePhysicalName: string) {
    const page = await this.databaseService.connection
      .withSchema(project)
      .from('pages')
      .select('*')
      .where({ physical_name: pagePhysicalName })
      .first();

    if (!page) {
      throw new NotFoundException({ message: 'Page not found', project, page: pagePhysicalName });
    }

    // const fields = await connection(constants.database.tables.tenant.page_fields).where({ page_id: page.id });

    // for (let i = 0; i < fields.length; i++) {
    //   const field = fields[i];

    //   if (field.type === 7) {
    //     const [relation_field] = await connection(constants.database.tables.tenant.relation_definitions)
    //       .join(
    //         constants.database.tables.tenant.page_fields,
    //         'relation_definitions.relation_label_field_id',
    //         'page_fields.id',
    //       )
    //       .select('model_fields.*')
    //       .where({ field_id: field.id });

    //     fields[i].relation = {
    //       id: relation_field.id,
    //       physical_name: relation_field.physical_name,
    //     };
    //   }
    // }

    // return { ...page, fields };

    return page;
  }

  async create(input: CreatePageInput, project: string) {
    const alreadyExists = await this.databaseService.connection
      .withSchema(project)
      .from('pages')
      .select('*')
      .where({ physical_name: input.physicalName })
      .first();

    if (alreadyExists) {
      throw new ConflictException({ message: 'Page already exists', input, project });
    }

    if (input.section && !isNaN(input.section)) {
      const sectionExists = await this.databaseService.connection
        .withSchema(project)
        .from('sections')
        .where({ id: input.section, section_for: 'page' })
        .first();

      if (input.section && !sectionExists) {
        throw new NotFoundException({ message: 'Section not found or not meant for page', input, project });
      }
    }

    try {
      const [page] = await this.databaseService.connection
        .withSchema(project)
        .table('pages')
        .insert({
          logical_name: input.logicalName,
          physical_name: input.physicalName,
          description: input.description || null,
          section_id: input.section || null,
        })
        .returning('*');

      return page;
    } catch (error) {
      throw new InternalServerErrorException({
        message: 'Failed to create page',
        error: { message: error.message, stack: error.stack },
        input,
        project,
      });
    }
  }

  async update(connection: Knex, pagePhysicalName: string, updatePageDto: UpdatePageDto) {
    const [page] = await connection(constants.database.tables.tenant.pages)
      .select('*')
      .where({ physical_name: pagePhysicalName });

    if (!page) throw new NotFoundException(['Model not found']);

    const pageChanges = {};

    if (updatePageDto.section_id || updatePageDto.section_id == 0) {
      const [sectionExists] = await connection(constants.database.tables.tenant.sections)
        .select()
        .where({ id: updatePageDto.section_id });

      if (!sectionExists) throw new NotFoundException(['Section with provided id not found']);

      pageChanges['section_id'] = updatePageDto.section_id;
    }

    if (updatePageDto.physical_name && updatePageDto.physical_name !== pagePhysicalName) {
      const [physicalNameAlredyExists] = await connection(constants.database.tables.tenant.pages)
        .select('*')
        .where({ physical_name: updatePageDto.physical_name });

      if (physicalNameAlredyExists)
        throw new ConflictException(['Page with the physical name provided already exists']);

      pageChanges['physical_name'] = updatePageDto.physical_name;
    }

    if (updatePageDto.description) pageChanges['description'] = updatePageDto.description;

    if (updatePageDto.logical_name) pageChanges['logical_name'] = updatePageDto.logical_name;

    try {
      let pageUpdated;

      await connection.transaction(async (trx) => {
        [pageUpdated] = await trx(constants.database.tables.tenant.pages)
          .where({ physical_name: pagePhysicalName })
          .update({ ...pageChanges })
          .returning('*');
      });

      return pageUpdated;
    } catch (error) {
      throw new InternalServerErrorException(error);
    }
  }

  async remove(connection: Knex, pagePhysicalName: string) {
    const [page] = await connection(constants.database.tables.tenant.pages)
      .select('*')
      .where({ physical_name: pagePhysicalName });

    if (!page) throw new NotFoundException(['Model not found']);

    try {
      let deletedPage;

      await connection.transaction(async (trx) => {
        await trx(constants.database.tables.tenant.page_fields).del().where({ page_id: page.id });

        [deletedPage] = await trx(constants.database.tables.tenant.pages).del().where({ id: page.id }).returning('*');
      });

      return deletedPage;
    } catch (error) {
      throw new InternalServerErrorException(error);
    }
  }

  async createField(project: Project, createFieldDto: CreateFieldDto) {
    const fieldType = getFieldTypeById(+createFieldDto.type_id);

    const [page] = await this.databaseService.connection(constants.database.tables.tenant.pages).where({
      id: createFieldDto.page_id,
    });

    if (!page) {
      throw new NotFoundException(['page not found']);
    }

    // If fieldType id is 7 (relation), check if there is a valid target_model_id
    if (fieldType.id === 7) {
      if (createFieldDto.default_value !== undefined) {
        throw new BadRequestException(['default could not be set in relation type field']);
      }

      if (!createFieldDto.relation_model_id) {
        throw new BadRequestException(['relation_model_id must be a number conforming to the specified constraints']);
      }

      if (
        !createFieldDto.relation_type ||
        (!createFieldDto.relation_type.toLowerCase().includes('1x1') &&
          !createFieldDto.relation_type.toLowerCase().includes('1xn') &&
          !createFieldDto.relation_type.toLowerCase().includes('nxn'))
      ) {
        throw new BadRequestException(["relation_type must be '1x1', '1xN' or 'NxN'"]);
      }
      createFieldDto.relation_type =
        createFieldDto.relation_type[0].toUpperCase() + 'x' + createFieldDto.relation_type[2].toUpperCase();

      if (!createFieldDto.relation_label_field_id) {
        throw new BadRequestException([
          'relation_label_field_id must be a number conforming to the specified constraints',
        ]);
      }
      const [target_model] = await this.databaseService.connection(constants.database.tables.tenant.models).where({
        id: createFieldDto.relation_model_id,
      });

      if (!target_model) {
        throw new NotFoundException(['relation model not found']);
      }

      const [labelMf] = await this.databaseService.connection(constants.database.tables.tenant.model_fields).where({
        id: +createFieldDto.relation_label_field_id,
      });

      if (!labelMf) throw new NotFoundException(['relation_label_field_id provided is invalid']);

      if (labelMf.model_id != createFieldDto.relation_model_id)
        throw new BadRequestException(['relation_label_field_id must belong to the relation target model']);

      if (labelMf.type != 0 && labelMf.type != 2)
        throw new BadRequestException(["relation_label_field_id field-type can only be 'Testo' or 'Email'"]);
    }

    const pageFieldRecord = {
      logical_name: createFieldDto.logical_name,
      physical_name: createFieldDto.physical_name,
      description: createFieldDto.description,
      type: +createFieldDto.type_id,
      page_id: createFieldDto.page_id,
      required: createFieldDto.required,
      placeholder: createFieldDto.placeholder,
      content: '',
    };

    if (fieldType.id === 6) {
      if (createFieldDto.multiple_values === undefined)
        throw new BadRequestException(["field 'multiple_values' must be provided in case of field type 'media'"]);

      pageFieldRecord['multiple_values'] = createFieldDto.multiple_values;
    }

    const [alreadyExistFieldPhysicalName] = await this.databaseService
      .connection(constants.database.tables.tenant.page_fields)
      .select('*')
      .where({
        physical_name: createFieldDto.physical_name,
        page_id: createFieldDto.page_id,
      });

    if (alreadyExistFieldPhysicalName) throw new ConflictException(['Physical name provided already exists']);

    try {
      let createdField;

      await this.databaseService.connection.transaction(async (trx) => {
        [createdField] = await trx(constants.database.tables.tenant.page_fields).insert(pageFieldRecord).returning('*');

        if (fieldType.id === 7) {
          const [rel_def] = await trx(constants.database.tables.tenant.relation_definitions)
            .insert({
              source: createFieldDto.page_id,
              model: createFieldDto.relation_model_id,
              field_id: createdField.id,
              relation_type: createFieldDto.relation_type,
              relation_for: 'page',
              relation_label_field_id: createFieldDto.relation_label_field_id,
            })
            .returning('*');

          const id_1 = createdField.id;
          const id_2 = 0;

          const relation_definition_id = rel_def.id;

          const [relation] = await trx(constants.database.tables.tenant.relations)
            .insert({
              id_1,
              id_2,
              relation_definition_id,
            })
            .returning('*');

          await trx(constants.database.tables.tenant.page_fields)
            .update({
              content: relation.id,
            })
            .where({ id: createdField.id })
            .returning('*');
        }
      });

      if (createFieldDto.type_id === 7)
        return {
          ...createdField,
          relation_model_id: createFieldDto.relation_model_id,
          relation_type: createFieldDto.relation_type,
          relation_label_field_id: createFieldDto.relation_label_field_id,
        };

      return createdField;
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException(error);
    }
  }

  async getFieldContent(connection: Knex, pagePhysicalName: string, fieldPhysicalName: string) {
    const [page] = await connection(constants.database.tables.tenant.pages)
      .select('*')
      .where({ physical_name: pagePhysicalName });

    if (!page) throw new NotFoundException(['Page not found']);

    const [field] = await connection(constants.database.tables.tenant.page_fields)
      .select('*')
      .where({ physical_name: fieldPhysicalName });

    if (!field) throw new NotFoundException(['Field not found']);

    let requestedContent = field.content;

    if (field.type === 6) {
      if (requestedContent === '') return { content: {} };

      requestedContent = requestedContent.split(',').map((item) => Number.parseInt(item));

      const medias = await connection('media').select('*').whereIn('media.id', requestedContent);

      requestedContent = medias.map((media) => ({
        ...media,
        url: `https://cdn.usechow.com/projects/${connection.client.config.connection.database}/media/${media.resource_name}`,
      }));
    }

    if (field.type === 7) {
      if (requestedContent === '') return { content: {} };

      const [relation_info] = await connection(constants.database.tables.tenant.relations)
        .where('relations.id', requestedContent)
        .join(
          constants.database.tables.tenant.relation_definitions,
          'relations.relation_definition_id',
          'relation_definitions.id',
        )
        .join(constants.database.tables.tenant.models, 'relation_definitions.model', 'models.id')
        .select('relations.id_2', 'models.physical_name', 'relation_definitions.relation_label_field_id');

      if (!relation_info || relation_info.id_2 === 0) {
        return { content: {} };
      }

      const target_model = relation_info.physical_name;
      const target_content_id = relation_info.id_2;
      const [target_content] = await connection(`m_${target_model}`).where({
        id: target_content_id,
      });

      // Gets relation label corrisponding model_field record
      const [label_mf] = await connection(constants.database.tables.tenant.model_fields).where({
        id: relation_info.relation_label_field_id,
      });

      // Gets label value from target content based on label field physicalname
      const label = target_content[label_mf.physical_name];

      requestedContent = { ...target_content, label };
    }

    return { content: requestedContent };
  }

  async updateField(
    connection: Knex,
    pagePhysicalName: string,
    fieldPhysicalName: string,
    updateFieldDto: UpdateFieldDto,
  ) {
    const [page] = await connection(constants.database.tables.tenant.pages)
      .select('*')
      .where({ physical_name: pagePhysicalName });

    if (!page) throw new NotFoundException(['Page not found']);

    const [field] = await connection(constants.database.tables.tenant.page_fields)
      .select('*')
      .where({ physical_name: fieldPhysicalName });

    if (!field) throw new NotFoundException(['Field not found']);

    const fieldChanges = {};

    if (updateFieldDto.logical_name) fieldChanges['logical_name'] = updateFieldDto.logical_name;

    if (updateFieldDto.description) fieldChanges['description'] = updateFieldDto.description;

    if (updateFieldDto.placeholder !== undefined) fieldChanges['placeholder'] = updateFieldDto.placeholder;

    if (updateFieldDto.content !== undefined) fieldChanges['content'] = updateFieldDto.content;

    if (!Object.keys(fieldChanges).length)
      throw new BadRequestException(['At least one valid property must be provided']);

    if (fieldChanges['content']) {
      if (field.type === 6) {
        await validateMediaFieldIds(connection.withSchema(''), field, fieldChanges['content']);

        fieldChanges['content'] = fieldChanges['content'].join(',');
      }

      if (field.type === 7) {
        const [rel_def] = await connection(constants.database.tables.tenant.relation_definitions)
          .select('id', 'model')
          .where({
            field_id: field.id,
          });

        const relation_definition_id = rel_def.id;
        const model_target = rel_def.model;

        // Check if id_2 exists
        const [target_model_name] = await connection(constants.database.tables.tenant.models)
          .select('physical_name')
          .where({
            id: model_target,
          });

        const [val] = await connection(`m_${target_model_name.physical_name}`).select('*').where({
          id: fieldChanges['content'],
        });

        if (!val) {
          throw new NotFoundException([
            `Content reference not found! (models='${target_model_name.physical_name}', id='${fieldChanges['content']}')`,
          ]);
        }

        await connection(constants.database.tables.tenant.relations)
          .update({
            id_2: fieldChanges['content'],
          })
          .where({
            relation_definition_id,
          })
          .returning('*');
        delete fieldChanges['content'];
      }
    }

    if (!Object.keys(fieldChanges).length) {
      const [updatedField] = await connection(constants.database.tables.tenant.page_fields)
        .select('*')
        .where({ physical_name: fieldPhysicalName });
      return updatedField;
    }

    try {
      const [updatedField] = await connection(constants.database.tables.tenant.page_fields)
        .where({ physical_name: fieldPhysicalName })
        .update(fieldChanges)
        .returning('*');

      return updatedField;
    } catch (error) {
      throw new InternalServerErrorException([error]);
    }
  }

  async removeField(connection: Knex, pagePhysicalName: string, fieldPhysicalName: string) {
    const [page] = await connection(constants.database.tables.tenant.pages)
      .select('*')
      .where({ physical_name: pagePhysicalName });

    if (!page) throw new NotFoundException(['Model not found']);

    try {
      let deletedField;
      await connection.transaction(async (trx) => {
        [deletedField] = await trx(constants.database.tables.tenant.page_fields)
          .where({ page_id: page.id, physical_name: fieldPhysicalName })
          .del()
          .returning('*');

        if (!deletedField) throw new NotFoundException(['Field not found']);

        if (deletedField.type === 7) {
          const [rel] = await trx(constants.database.tables.tenant.relations)
            .where({ id: +deletedField.content })
            .del()
            .returning('*');

          await trx(constants.database.tables.tenant.relation_definitions)
            .where({ id: +rel.relation_definition_id })
            .del()
            .returning('*');
        }
      });

      return deletedField;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;

      throw new InternalServerErrorException(error);
    }
  }
}
