import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import constants from 'src/constants';
import { getFieldTypeById } from 'src/constants/fieldTypes';
import { DatabaseService } from '../database/database.service';
import { CreateContentDto, UpdateContentDto } from './dto/index';

@Injectable()
export class ContentService {
  constructor(private databaseService: DatabaseService) {}

  async findAll(adminId: number, projectPhysicalName: string, modelId: number) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    if (!modelId)
      throw new BadRequestException(['model id must be present in the header']);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [model] = await projectDb(
      constants.database.tables.tenant.models,
    ).where({
      id: modelId,
    });

    if (!model) throw new NotFoundException(['model not found']);

    // Get all fields of this model
    const modelFields = await projectDb(
      constants.database.tables.tenant.model_fields,
    ).where({
      model_id: modelId,
    });
    ////////////////////////////////

    // Get all contents of the model and do changes if needed
    const contents = await projectDb(`m_${model.physical_name}`);
    for (const field of modelFields) {
      // If this field contains a relation (type 6) get the content linked
      if (field.type === 6) {
        for (const c of contents) {
          // Get info of the relation
          const [relation_info] = await projectDb(
            constants.database.tables.tenant.relations,
          )
            .where('relations.id', c[field.physical_name])
            .join(
              constants.database.tables.tenant.relation_definitions,
              'relations.relation_definition_id',
              'relation_definitions.id',
            )
            .join(
              constants.database.tables.tenant.models,
              'relation_definitions.model_2',
              'models.id',
            );
          ////////////////////////////

          // If a new relation field is inserted and try
          // to fetch contents, relation_info will be null
          if (!relation_info) {
            c[field.physical_name] = null;
            continue;
          }

          // Fetch the content
          const target_model = relation_info.physical_name;
          const target_content_id = relation_info.id_2;
          const [target_content] = await projectDb(`m_${target_model}`).where({
            id: target_content_id,
          });
          ////////////////////

          // Chanche the field content with the respective value
          c[field.physical_name] = target_content;
        }
      }
    }
    /////////////////////////////////////////////

    try {
      return contents;
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException();
    }
  }

  async findOne(
    adminId: number,
    projectPhysicalName: string,
    modelId: number,
    contentId: number,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    if (!modelId)
      throw new BadRequestException(['model id must be present in the header']);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [model] = await projectDb(
      constants.database.tables.tenant.models,
    ).where({
      id: modelId,
    });

    if (!model) throw new NotFoundException(['model not found']);

    const [requestedContent] = await projectDb(
      `m_${model.physical_name}`,
    ).where({
      id: contentId,
    });

    if (!requestedContent) throw new NotFoundException(['content not found']);

    const modelFields = await projectDb(
      constants.database.tables.tenant.model_fields,
    ).where({
      model_id: modelId,
    });

    for (const field of modelFields) {
      if (field.type === 6) {
        const [relation_info] = await projectDb(
          constants.database.tables.tenant.relations,
        )
          .where('relations.id', requestedContent[field.physical_name])
          .join(
            constants.database.tables.tenant.relation_definitions,
            'relations.relation_definition_id',
            'relation_definitions.id',
          )
          .join(
            constants.database.tables.tenant.models,
            'relation_definitions.model_2',
            'models.id',
          );

        if (!relation_info) {
          requestedContent[field.physical_name] = null;
          continue;
        }

        const target_model = relation_info.physical_name;
        const target_content_id = relation_info.id_2;
        const [target_content] = await projectDb(`m_${target_model}`).where({
          id: target_content_id,
        });

        requestedContent[field.physical_name] = target_content;
      }
    }

    return requestedContent;
  }

  async create(
    adminId: number,
    projectPhysicalName: string,
    modelId: number,
    createContentDto: CreateContentDto,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    if (!modelId)
      throw new BadRequestException(['model id must be present in the header']);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [model] = await projectDb(
      constants.database.tables.tenant.models,
    ).where({
      id: modelId,
    });

    if (!model) throw new NotFoundException(['model not found']);

    const modelFields = await projectDb(
      constants.database.tables.tenant.model_fields,
    ).where({
      model_id: modelId,
    });

    const contentRow = {};
    const relationFields = [];

    for (const field of modelFields) {
      const fieldName = field.physical_name;

      if (!(fieldName in createContentDto)) {
        if (!field.required) continue;

        throw new BadRequestException([`${fieldName} is a required field`]);
      }

      const fieldType = getFieldTypeById(+field.type);

      if (typeof createContentDto[fieldName] !== fieldType.jsVarType)
        throw new BadRequestException([
          `${fieldName} data-type must be '${
            fieldType.jsVarType
          }', not '${typeof createContentDto[fieldName]}'`,
        ]);

      contentRow[fieldName] = createContentDto[fieldName];

      if (fieldType.id === 6)
        relationFields.push({ id: field.id, name: fieldName });
    }

    if (!Object.keys(contentRow).length)
      throw new BadRequestException(['no valid fields provided']);

    try {
      let insertedContent;
      await projectDb.transaction(async (trx) => {
        [insertedContent] = await trx(`m_${model.physical_name}`)
          .insert(contentRow)
          .returning('*');

        for (const rf of relationFields) {
          const id_1 = insertedContent.id;
          const id_2 = contentRow[rf.name];

          const [rel_def] = await trx(
            constants.database.tables.tenant.relation_definitions,
          )
            .select('id', 'model_2')
            .where({
              model_field_id: rf.id,
            });

          const relation_definition_id = rel_def.id;
          const model_2 = rel_def.model_2;

          // Check if id_2 exists
          const [target_model_name] = await trx(
            constants.database.tables.tenant.models,
          )
            .select('physical_name')
            .where({
              id: model_2,
            });

          const [val] = await trx(`m_${target_model_name.physical_name}`)
            .select('*')
            .where({
              id: id_2,
            });

          if (!val) {
            throw new NotFoundException([
              `Content reference not found! (models='${target_model_name.physical_name}, id=${id_2}')`,
            ]);
          }

          const [rel] = await trx(constants.database.tables.tenant.relations)
            .insert({
              id_1,
              id_2,
              relation_definition_id,
            })
            .returning('*');

          await trx(`m_${model.physical_name}`)
            .update(rf.name, rel.id)
            .where({ id: insertedContent.id })
            .returning('*');

          insertedContent[rf.name] = val;
        }
      });

      return insertedContent;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      console.log(error);
      throw new InternalServerErrorException();
    }
  }

  async update(
    adminId: number,
    projectPhysicalName: string,
    modelId: number,
    contentId: number,
    updateContentDto: UpdateContentDto,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    if (!modelId)
      throw new BadRequestException(['model id must be present in the header']);

    if (!contentId)
      throw new BadRequestException([
        'content id must be present in the header',
      ]);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [model] = await projectDb(
      constants.database.tables.tenant.models,
    ).where({
      id: modelId,
    });

    if (!model) throw new NotFoundException(['model not found']);

    const modelFields = await projectDb(
      constants.database.tables.tenant.model_fields,
    ).where({
      model_id: modelId,
    });

    const contentRow = {};
    const relationFields = [];

    for (const field of modelFields) {
      const fieldName = field.physical_name;

      if (!(fieldName in updateContentDto)) continue;

      const fieldType = getFieldTypeById(+field.type);

      if (typeof updateContentDto[fieldName] !== fieldType.jsVarType)
        throw new BadRequestException([
          `${fieldName} data-type must be '${
            fieldType.jsVarType
          }', not '${typeof updateContentDto[fieldName]}'`,
        ]);

      contentRow[fieldName] = updateContentDto[fieldName];

      if (fieldType.id === 6)
        relationFields.push({ id: field.id, name: fieldName });
    }

    if (!Object.keys(contentRow).length)
      throw new BadRequestException(['no valid fields provided']);

    let updatedContent;
    await projectDb.transaction(async (trx) => {
      [updatedContent] = await trx(`m_${model.physical_name}`)
        .update(contentRow)
        .where({ id: contentId })
        .returning('*');
      if (!updatedContent)
        throw new NotFoundException(['content to be updated not found']);

      for (const rf of relationFields) {
        const id_2 = contentRow[rf.name];

        const [rel_def] = await trx(
          constants.database.tables.tenant.relation_definitions,
        )
          .select('id', 'model_2')
          .where({
            model_field_id: rf.id,
          });

        const relation_definition_id = rel_def.id;
        const model_2 = rel_def.model_2;

        // Check if id_2 exists
        const [target_model_name] = await trx(
          constants.database.tables.tenant.models,
        )
          .select('physical_name')
          .where({
            id: model_2,
          });

        const [val] = await trx(`m_${target_model_name.physical_name}`)
          .select('*')
          .where({
            id: id_2,
          });

        if (!val) {
          throw new NotFoundException([
            `Content reference not found! (models='${target_model_name.physical_name}, id=${id_2}')`,
          ]);
        }

        await trx(constants.database.tables.tenant.relations)
          .update({
            id_2,
          })
          .where({
            relation_definition_id,
          })
          .returning('*');
      }
    });

    return updatedContent;
  }

  async remove(
    adminId: number,
    projectPhysicalName: string,
    modelId: number,
    contentId: number,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    if (!modelId)
      throw new BadRequestException(['model id must be present in the header']);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [model] = await projectDb(
      constants.database.tables.tenant.models,
    ).where({
      id: modelId,
    });

    if (!model) throw new NotFoundException(['model not found']);

    const [deletedContent] = await projectDb(`m_${model.physical_name}`)
      .del()
      .where({
        id: contentId,
      })
      .returning('*');

    if (!deletedContent) throw new NotFoundException(['content not found']);

    await projectDb(constants.database.tables.tenant.relations).del().where({
      id_1: deletedContent.id,
    });

    return deletedContent;
  }
}
