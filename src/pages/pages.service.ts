import {
  ConflictException,
  NotFoundException,
  Injectable,
  InternalServerErrorException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import constants from 'src/constants';
import { getFieldTypeById } from '../constants/fieldTypes';
import { DatabaseService } from '../database/database.service';
import { CreateFieldDto, UpdateFieldDto, UpdatePageDto } from './dto';
import { Page, PageType } from './entities';
import { checkIfPageExists, insertPage } from './pages.utils';
import { MediaService } from 'src/media/media.service';
import { validateMediaFieldIds } from 'src/content/content.utils';

@Injectable()
export class PagesService {
  constructor(
    private databaseService: DatabaseService,
    private mediaService: MediaService,
  ) {}

  async findAll(adminId: number, projectPhysicalName: string) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const foundPages = await projectDb(constants.database.tables.tenant.pages);

    return foundPages;
  }

  async findOne(
    adminId: number,
    projectPhysicalName: string,
    pagePhysicalName: string,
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

    const [page] = await projectDb(constants.database.tables.tenant.pages)
      .select('*')
      .where({ physical_name: pagePhysicalName });

    if (!page) {
      throw new NotFoundException(['Page Not Found']);
    }

    const fields = await projectDb(
      constants.database.tables.tenant.page_fields,
    ).where({ page_id: page.id });

    for (let i = 0; i < fields.length; i++) {
      const field = fields[i];

      if (field.type === 7) {
        const [relation_field] = await projectDb(
          constants.database.tables.tenant.relation_definitions,
        )
          .join(
            constants.database.tables.tenant.page_fields,
            'relation_definitions.relation_label_field_id',
            'page_fields.id',
          )
          .select('model_fields.*')
          .where({ field_id: field.id });

        fields[i].relation = {
          id: relation_field.id,
          physical_name: relation_field.physical_name,
        };
      }
    }

    return { ...page, fields };
  }

  async create(adminId: number, projectPhysicalName: string, page: PageType) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const pageExists = await checkIfPageExists(projectDb, page.physicalName);
    if (pageExists) throw new ConflictException(['Page already exists']);

    const [sectionExists] = await projectDb(
      constants.database.tables.tenant.sections,
    )
      .select('*')
      .where({ id: page.sectionId });

    if (!sectionExists)
      throw new NotFoundException(['Section with provided id not found']);

    if (sectionExists.section_for !== 'page')
      throw new BadRequestException(["This section wasn't mean for page!"]);

    try {
      let insertedPage;

      await projectDb.transaction(async (trx) => {
        insertedPage = await insertPage(trx, page);
      });

      return Page.toJson(insertedPage);
    } catch (error) {
      throw new InternalServerErrorException(error);
    }
  }

  async update(
    adminId: number,
    projectPhysicalName: string,
    pagePhysicalName: string,
    updatePageDto: UpdatePageDto,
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

    const [page] = await projectDb(constants.database.tables.tenant.pages)
      .select('*')
      .where({ physical_name: pagePhysicalName });

    if (!page) throw new NotFoundException(['Model not found']);

    const pageChanges = {};

    if (updatePageDto.section_id || updatePageDto.section_id == 0) {
      const [sectionExists] = await projectDb(
        constants.database.tables.tenant.sections,
      )
        .select()
        .where({ id: updatePageDto.section_id });

      if (!sectionExists)
        throw new NotFoundException(['Section with provided id not found']);

      pageChanges['section_id'] = updatePageDto.section_id;
    }

    if (
      updatePageDto.physical_name &&
      updatePageDto.physical_name !== pagePhysicalName
    ) {
      const [physicalNameAlredyExists] = await projectDb(
        constants.database.tables.tenant.pages,
      )
        .select('*')
        .where({ physical_name: updatePageDto.physical_name });

      if (physicalNameAlredyExists)
        throw new ConflictException([
          'Page with the physical name provided already exists',
        ]);

      pageChanges['physical_name'] = updatePageDto.physical_name;
    }

    if (updatePageDto.description)
      pageChanges['description'] = updatePageDto.description;

    if (updatePageDto.logical_name)
      pageChanges['logical_name'] = updatePageDto.logical_name;

    try {
      let pageUpdated;

      await projectDb.transaction(async (trx) => {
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

  async remove(
    adminId: number,
    projectPhysicalName: string,
    pagePhysicalName: string,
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

    const [page] = await projectDb(constants.database.tables.tenant.pages)
      .select('*')
      .where({ physical_name: pagePhysicalName });

    if (!page) throw new NotFoundException(['Model not found']);

    try {
      let deletedPage;

      await projectDb.transaction(async (trx) => {
        await trx(constants.database.tables.tenant.page_fields)
          .del()
          .where({ page_id: page.id });

        [deletedPage] = await trx(constants.database.tables.tenant.pages)
          .del()
          .where({ id: page.id })
          .returning('*');
      });

      return deletedPage;
    } catch (error) {
      throw new InternalServerErrorException(error);
    }
  }

  async createField(
    adminId: number,
    projectPhysicalName: string,
    createFieldDto: CreateFieldDto,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const fieldType = getFieldTypeById(+createFieldDto.type_id);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [page] = await projectDb(
      constants.database.tables.tenant.pages,
    ).where({
      id: createFieldDto.page_id,
    });

    if (!page) {
      throw new NotFoundException(['page not found']);
    }

    // If fieldType id is 7 (relation), check if there is a valid target_model_id
    if (fieldType.id === 7) {
      if (createFieldDto.default_value !== undefined) {
        throw new BadRequestException([
          'default could not be set in relation type field',
        ]);
      }

      if (!createFieldDto.relation_model_id) {
        throw new BadRequestException([
          'relation_model_id must be a number conforming to the specified constraints',
        ]);
      }

      if (
        !createFieldDto.relation_type ||
        (!createFieldDto.relation_type.toLowerCase().includes('1x1') &&
          !createFieldDto.relation_type.toLowerCase().includes('1xn') &&
          !createFieldDto.relation_type.toLowerCase().includes('nxn'))
      ) {
        throw new BadRequestException([
          "relation_type must be '1x1', '1xN' or 'NxN'",
        ]);
      }
      createFieldDto.relation_type =
        createFieldDto.relation_type[0].toUpperCase() +
        'x' +
        createFieldDto.relation_type[2].toUpperCase();

      if (!createFieldDto.relation_label_field_id) {
        throw new BadRequestException([
          'relation_label_field_id must be a number conforming to the specified constraints',
        ]);
      }
      const [target_model] = await projectDb(
        constants.database.tables.tenant.models,
      ).where({
        id: createFieldDto.relation_model_id,
      });

      if (!target_model) {
        throw new NotFoundException(['relation model not found']);
      }

      const [labelMf] = await projectDb(
        constants.database.tables.tenant.model_fields,
      ).where({ id: +createFieldDto.relation_label_field_id });

      if (!labelMf)
        throw new NotFoundException([
          `relation_label_field_id provided is invalid`,
        ]);

      if (labelMf.model_id != createFieldDto.relation_model_id)
        throw new BadRequestException([
          'relation_label_field_id must belong to the relation target model',
        ]);

      if (labelMf.type != 0 && labelMf.type != 2)
        throw new BadRequestException([
          `relation_label_field_id field-type can only be 'Testo' or 'Email'`,
        ]);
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
        throw new BadRequestException([
          `field 'multiple_values' must be provided in case of field type 'media'`,
        ]);

      pageFieldRecord['multiple_values'] = createFieldDto.multiple_values;
    }

    const [alreadyExistFieldPhysicalName] = await projectDb(
      constants.database.tables.tenant.page_fields,
    )
      .select('*')
      .where({
        physical_name: createFieldDto.physical_name,
        page_id: createFieldDto.page_id,
      });

    if (alreadyExistFieldPhysicalName)
      throw new ConflictException(['Physical name provided already exists']);

    try {
      let createdField;

      await projectDb.transaction(async (trx) => {
        [createdField] = await trx(constants.database.tables.tenant.page_fields)
          .insert(pageFieldRecord)
          .returning('*');

        if (fieldType.id === 7) {
          const [rel_def] = await trx(
            constants.database.tables.tenant.relation_definitions,
          )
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

          const [relation] = await trx(
            constants.database.tables.tenant.relations,
          )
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

  async getFieldContent(
    adminId: number,
    projectPhysicalName: string,
    pagePhysicalName: string,
    fieldPhysicalName: string,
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

    const [page] = await projectDb(constants.database.tables.tenant.pages)
      .select('*')
      .where({ physical_name: pagePhysicalName });

    if (!page) throw new NotFoundException(['Page not found']);

    const [field] = await projectDb(
      constants.database.tables.tenant.page_fields,
    )
      .select('*')
      .where({ physical_name: fieldPhysicalName });

    if (!field) throw new NotFoundException(['Field not found']);

    let requestedContent = field.content;

    if (field.type === 6) {
      if (requestedContent === '') return { content: {} };

      requestedContent = requestedContent
        .split(',')
        .map((item) => Number.parseInt(item));

      const medias = await projectDb('media')
        .select('*')
        .whereIn('media.id', requestedContent);

      requestedContent = medias.map((media) => ({
        ...media,
        url: `https://cdn.usechow.com/projects/${projectDb.client.config.connection.database}/media/${media.resource_name}`,
      }));
    }

    if (field.type === 7) {
      if (requestedContent === '') return { content: {} };

      const [relation_info] = await projectDb(
        constants.database.tables.tenant.relations,
      )
        .where('relations.id', requestedContent)
        .join(
          constants.database.tables.tenant.relation_definitions,
          'relations.relation_definition_id',
          'relation_definitions.id',
        )
        .join(
          constants.database.tables.tenant.models,
          'relation_definitions.model',
          'models.id',
        )
        .select(
          'relations.id_2',
          'models.physical_name',
          'relation_definitions.relation_label_field_id',
        );

      if (!relation_info || relation_info.id_2 === 0) {
        return { content: {} };
      }

      const target_model = relation_info.physical_name;
      const target_content_id = relation_info.id_2;
      const [target_content] = await projectDb(`m_${target_model}`).where({
        id: target_content_id,
      });

      // Gets relation label corrisponding model_field record
      const [label_mf] = await projectDb(
        constants.database.tables.tenant.model_fields,
      ).where({ id: relation_info.relation_label_field_id });

      // Gets label value from target content based on label field physicalname
      const label = target_content[label_mf.physical_name];

      requestedContent = { ...target_content, label };
    }

    return { content: requestedContent };
  }

  async updateField(
    adminId: number,
    projectPhysicalName: string,
    pagePhysicalName: string,
    fieldPhysicalName: string,
    updateFieldDto: UpdateFieldDto,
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

    const [page] = await projectDb(constants.database.tables.tenant.pages)
      .select('*')
      .where({ physical_name: pagePhysicalName });

    if (!page) throw new NotFoundException(['Page not found']);

    const [field] = await projectDb(
      constants.database.tables.tenant.page_fields,
    )
      .select('*')
      .where({ physical_name: fieldPhysicalName });

    if (!field) throw new NotFoundException(['Field not found']);

    const fieldChanges = {};

    if (updateFieldDto.logical_name)
      fieldChanges['logical_name'] = updateFieldDto.logical_name;

    if (updateFieldDto.description)
      fieldChanges['description'] = updateFieldDto.description;

    if (updateFieldDto.placeholder !== undefined)
      fieldChanges['placeholder'] = updateFieldDto.placeholder;

    if (updateFieldDto.content !== undefined)
      fieldChanges['content'] = updateFieldDto.content;

    if (!Object.keys(fieldChanges).length)
      throw new BadRequestException([
        'At least one valid property must be provided',
      ]);

    if (fieldChanges['content']) {
      if (field.type === 6) {
        await validateMediaFieldIds(projectDb, field, fieldChanges['content']);

        fieldChanges['content'] = fieldChanges['content'].join(',');
      }

      if (field.type === 7) {
        const [rel_def] = await projectDb(
          constants.database.tables.tenant.relation_definitions,
        )
          .select('id', 'model')
          .where({
            field_id: field.id,
          });

        const relation_definition_id = rel_def.id;
        const model_target = rel_def.model;

        // Check if id_2 exists
        const [target_model_name] = await projectDb(
          constants.database.tables.tenant.models,
        )
          .select('physical_name')
          .where({
            id: model_target,
          });

        const [val] = await projectDb(`m_${target_model_name.physical_name}`)
          .select('*')
          .where({
            id: fieldChanges['content'],
          });

        if (!val) {
          throw new NotFoundException([
            `Content reference not found! (models='${target_model_name.physical_name}', id='${fieldChanges['content']}')`,
          ]);
        }

        await projectDb(constants.database.tables.tenant.relations)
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
      const [updatedField] = await projectDb(
        constants.database.tables.tenant.page_fields,
      )
        .select('*')
        .where({ physical_name: fieldPhysicalName });
      return updatedField;
    }

    try {
      const [updatedField] = await projectDb(
        constants.database.tables.tenant.page_fields,
      )
        .where({ physical_name: fieldPhysicalName })
        .update(fieldChanges)
        .returning('*');

      return updatedField;
    } catch (error) {
      throw new InternalServerErrorException([error]);
    }
  }

  async removeField(
    adminId: number,
    projectPhysicalName: string,
    pagePhysicalName: string,
    fieldPhysicalName: string,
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

    const [page] = await projectDb(constants.database.tables.tenant.pages)
      .select('*')
      .where({ physical_name: pagePhysicalName });

    if (!page) throw new NotFoundException(['Model not found']);

    try {
      let deletedField;
      await projectDb.transaction(async (trx) => {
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
