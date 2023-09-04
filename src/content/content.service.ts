import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import constants from 'src/constants';
import { DatabaseService } from '../database/database.service';
import {
  validateContentDtoField,
  validateMediaFieldIds,
} from './content.utils';
import { CreateContentDto, UpdateContentDto } from './dto/index';
import { MediaService } from 'src/media/media.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class ContentService {
  private readonly logger = new Logger(ContentService.name);

  constructor(
    private databaseService: DatabaseService,
    private mediaService: MediaService,
  ) {}

  async findAllByRelationId(
    projectPhysicalName: string,
    modelFieldId: number,
    pagination: { skip: number; limit: number },
  ) {
    try {
      if (!projectPhysicalName)
        throw new BadRequestException([
          'project physical name must be present in the header',
        ]);

      const projectDb = await this.databaseService.getProjectDb(
        projectPhysicalName,
        -1,
      );

      if (!projectDb) throw new ForbiddenException();

      const [model] = await projectDb(
        constants.database.tables.tenant.relation_definitions,
      )
        .select('models.id')
        .where({
          field_id: modelFieldId,
        })
        .join(
          constants.database.tables.tenant.models,
          'relation_definitions.model',
          'models.id',
        );

      if (!model) throw new NotFoundException(['model not found']);

      return this.findAll(projectPhysicalName, model.id, pagination);
    } catch (error) {
      this.logger.error({ message: 'ERROR: getRelationData', error });
      throw error;
    }
  }

  async findAll(
    projectPhysicalName: string,
    modelId: number,
    pagination: { skip: number; limit: number },
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    if (!modelId)
      throw new BadRequestException(['model id must be present in the header']);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      -1,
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
    let contents = await projectDb(`m_${model.physical_name}`)
      .select('*')
      .offset(pagination.limit * pagination.skip)
      .limit(pagination.limit);

    for (const field of modelFields) {
      // If this field contains a relation (type 7) get the content linked
      if (field.type === 7) {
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
              'relation_definitions.model',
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

          // Gets relation label corrisponding model_field record
          const [label_mf] = await projectDb(
            constants.database.tables.tenant.model_fields,
          ).where({ id: relation_info.relation_label_field_id });

          // Gets label value from target content based on label field physicalname
          const label = target_content[label_mf.physical_name];

          // Chanche the field content with the respective value
          c[field.physical_name] = {
            ...target_content,
            label,
          };
        }
      }
    }

    contents = contents.map(async (row) => {
      let newRow = { ...row };
      await Promise.all(
        modelFields.map(async (field) => {
          if (field.type === 6) {
            if (row[field.physical_name] === null) {
              newRow = { ...newRow, [field.physical_name]: [] };
            } else {
              const medias = await projectDb('media')
                .select('*')
                .whereIn('media.id', row[field.physical_name]);

              newRow = {
                ...newRow,
                [field.physical_name]: medias.map((media) => ({
                  ...media,
                  url: `https://cdn.usechow.com/projects/${projectDb.client.config.connection.database}/media/${media.resource_name}`,
                })),
              };
            }
          }
        }),
      );

      return newRow;
    });

    try {
      return Promise.all(contents);
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException();
    }
  }

  async findOne(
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
      -1,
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
      // If this field contains media (type 6) get the media linked
      if (field.type === 6) {
        // If field is null, skip
        if (requestedContent[field.physical_name] === null) {
          return;
        }

        // Loop through the array of media ids and get the media
        requestedContent[field.physical_name] = await Promise.all(
          requestedContent[field.physical_name].map(async (id: number) => {
            return this.mediaService.findOne(projectPhysicalName, id);
          }),
        );
      }

      if (field.type === 7) {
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
            'relation_definitions.model',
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

        // Gets relation label corrisponding model_field record
        const [label_mf] = await projectDb(
          constants.database.tables.tenant.model_fields,
        ).where({ id: relation_info.relation_label_field_id });

        // Gets label value from target content based on label field physicalname
        const label = target_content[label_mf.physical_name];

        requestedContent[field.physical_name] = { ...target_content, label };
      }
    }

    return requestedContent;
  }

  async create(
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
      -1,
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

    const contentRecord = {};
    const relationsList = [];

    for (const mf of modelFields) {
      if (!(mf.physical_name in createContentDto)) {
        if (mf.required)
          throw new BadRequestException([
            `${mf.physical_name} is a required field`,
          ]);

        continue;
      }

      const currentDtoField = createContentDto[mf.physical_name];

      if (mf.type === 6) {
        await validateMediaFieldIds(projectDb, mf, currentDtoField);
      }

      validateContentDtoField(mf, currentDtoField);

      if (mf.type === 3) {
        try {
          const hash = await bcrypt.hash(currentDtoField, 12);
          contentRecord[mf.physical_name] = hash;

          continue;
        } catch (error) {
          console.log(error);
          throw new InternalServerErrorException('Error during text hashing');
        }
      }

      contentRecord[mf.physical_name] = currentDtoField;

      if (mf.type === 7)
        relationsList.push({ id: mf.id, name: mf.physical_name });
    }

    try {
      let insertedContent;
      await projectDb.transaction(async (trx) => {
        [insertedContent] = await trx(`m_${model.physical_name}`)
          .insert(contentRecord)
          .returning('*');

        for (const rf of relationsList) {
          const id_1 = insertedContent.id;
          const id_2 = contentRecord[rf.name];

          const [rel_def] = await trx(
            constants.database.tables.tenant.relation_definitions,
          )
            .select('id', 'model')
            .where({
              field_id: rf.id,
            });

          const relation_definition_id = rel_def.id;
          const model_target = rel_def.model;

          // Check if id_2 exists
          const [target_model_name] = await trx(
            constants.database.tables.tenant.models,
          )
            .select('physical_name')
            .where({
              id: model_target,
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
      -1,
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

    const contentRecord = {};
    const relationsList = [];

    for (const mf of modelFields) {
      if (!(mf.physical_name in updateContentDto)) continue;

      const currentDtoField = updateContentDto[mf.physical_name];

      if (mf.type === 6) {
        await validateMediaFieldIds(projectDb, mf, currentDtoField);
      }

      validateContentDtoField(mf, currentDtoField);

      if (mf.type === 3) {
        try {
          const hash = await bcrypt.hash(currentDtoField, 12);
          contentRecord[mf.physical_name] = hash;

          continue;
        } catch (error) {
          console.log(error);
          throw new InternalServerErrorException('Error during text hashing');
        }
      }

      contentRecord[mf.physical_name] = currentDtoField;

      if (mf.type === 7)
        relationsList.push({ id: mf.id, name: mf.physical_name });
    }

    if (!Object.keys(contentRecord).length)
      throw new BadRequestException(['no valid fields provided']);

    let updatedContent;
    await projectDb.transaction(async (trx) => {
      [updatedContent] = await trx(`m_${model.physical_name}`)
        .update(contentRecord)
        .where({ id: contentId })
        .returning('*');

      if (!updatedContent)
        throw new NotFoundException(['content to be updated not found']);

      for (const rf of relationsList) {
        const id_2 = contentRecord[rf.name];

        const [rel_def] = await trx(
          constants.database.tables.tenant.relation_definitions,
        )
          .select('id', 'model')
          .where({
            field_id: rf.id,
          });

        const relation_definition_id = rel_def.id;
        const model_target = rel_def.model;

        // Check if id_2 exists
        const [target_model_name] = await trx(
          constants.database.tables.tenant.models,
        )
          .select('physical_name')
          .where({
            id: model_target,
          });

        const [val] = await trx(`m_${target_model_name.physical_name}`)
          .select('*')
          .where({
            id: id_2,
          });

        if (!val) {
          throw new NotFoundException([
            `Content reference not found! (models='${target_model_name.physical_name}', id='${id_2}')`,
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
      -1,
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
