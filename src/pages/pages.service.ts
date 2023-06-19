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
import { checkIfPageExists, createPageTable, insertPage } from './pages.utils';

@Injectable()
export class PagesService {
  constructor(private databaseService: DatabaseService) {}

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

      if (field.type === 6) {
        const [relation_def] = await projectDb(
          constants.database.tables.tenant.relation_definitions,
        )
          .select('*')
          .where({ page_field_id: field.id });

        fields[i].relation_definition = relation_def;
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
        await createPageTable(trx, page);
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
        if (pageChanges['physical_name']) {
          await trx.schema.renameTable(
            `p_${pagePhysicalName}`,
            `p_${pageChanges['physical_name']}`,
          );
        }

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
        await trx.schema.dropTable(`p_${pagePhysicalName}`);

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

      const [target_model] = await projectDb(
        constants.database.tables.tenant.models,
      ).where({
        id: createFieldDto.relation_model_id,
      });

      if (!target_model) {
        throw new NotFoundException(['relation model not found']);
      }
    }

    const pageFieldRecord = {
      logical_name: createFieldDto.logical_name,
      physical_name: createFieldDto.physical_name,
      description: createFieldDto.description,
      type: +createFieldDto.type_id,
      page_id: createFieldDto.page_id,
      required: createFieldDto.required,
      placeholder: createFieldDto.placeholder,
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

        await trx.raw(
          `ALTER TABLE "p_${page.physical_name}" ADD ${
            createFieldDto.physical_name
          } ${fieldType.physicalName} DEFAULT ${
            createFieldDto.default_value
              ? `'${createFieldDto.default_value}'`
              : 'NULL'
          };`,
        );

        if (fieldType.id === 7) {
          await trx(
            constants.database.tables.tenant.relation_definitions,
          ).insert({
            source: createFieldDto.page_id,
            model: createFieldDto.relation_model_id,
            model_field_id: createdField.id,
            relation_type: createFieldDto.relation_type,
            relation_for: 'page',
          });
        }
      });

      if (createFieldDto.type_id === 7)
        return {
          ...createdField,
          relation_model_id: createFieldDto.relation_model_id,
          relation_type: createFieldDto.relation_type,
        };

      return createdField;
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException(error);
    }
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

    if (!Object.keys(fieldChanges).length)
      throw new BadRequestException([
        'At least one valid property must be provided',
      ]);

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

        await trx.schema.alterTable(`p_${page.physical_name}`, (table) => {
          table.dropColumn(fieldPhysicalName);
        });
      });

      return deletedField;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;

      throw new InternalServerErrorException(error);
    }
  }
}
