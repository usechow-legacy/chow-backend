import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import constants from 'src/constants';
import {
  validateContentDtoField,
  validateMediaFieldIds,
} from './content.utils';
import { CreateContentDto, UpdateContentDto } from './dto/index';
import { MediaService } from 'src/media/media.service';
import * as bcrypt from 'bcrypt';
import { Knex } from 'knex';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';
import { FieldTypeEnum } from 'src/constants/fieldTypes';
import { ModelField, ModelFieldType } from 'src/models/entities';
import { isArray, pickBy } from 'lodash';

type DataToAddType = {
  field?: ModelFieldType;
  value?: string | number | boolean | { [key: string]: any } | Array<number>;
};

@Injectable()
export class ContentService {
  private readonly logger = new Logger(ContentService.name);

  constructor(
    private mediaService: MediaService,
    private configService: ConfigService,
  ) {}

  async findAllByRelationId(
    connection: Knex,
    modelFieldId: number,
    pagination: { skip: number; limit: number },
  ) {
    const [model] = await connection(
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

    if (!model)
      throw new NotFoundException([
        'model-field id provided not found in relations',
      ]);

    return this.findAll(connection, model.id, pagination);
  }

  async findAll(
    connection: Knex,
    modelId: number,
    pagination: { skip: number; limit: number },
  ) {
    if (!modelId)
      throw new BadRequestException(['model id must be present in the header']);

    const [model] = await connection(
      constants.database.tables.tenant.models,
    ).where({
      id: modelId,
    });

    if (!model) throw new NotFoundException(['model not found']);

    // Get all fields of this model
    const modelFields = await connection(
      constants.database.tables.tenant.model_fields,
    ).where({
      model_id: modelId,
    });
    ////////////////////////////////

    // Get all contents of the model and do changes if needed
    let contents = await connection(`m_${model.physical_name}`)
      .select('*')
      .offset(pagination.limit * pagination.skip)
      .limit(pagination.limit);

    for (const field of modelFields) {
      // If this field contains a relation (type 7) get the content linked
      if (field.type === 7) {
        for (const c of contents) {
          // Get info of the relation
          const [relation_info] = await connection(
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
          const [target_content] = await connection(`m_${target_model}`).where({
            id: target_content_id,
          });
          ////////////////////

          // Gets relation label corrisponding model_field record
          const [label_mf] = await connection(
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
              const medias = await connection('media')
                .select('*')
                .whereIn('media.id', row[field.physical_name]);

              newRow = {
                ...newRow,
                [field.physical_name]: await Promise.all(
                  medias.map(async (media) => {
                    const url = await this.mediaService.getPresignedUrl(
                      new GetObjectCommand({
                        Bucket: this.configService.get<string>('spaces.bucket'),
                        Key: `projects/${connection.client.config.connection.database}/media/${media.resource_name}`,
                      }),
                    );

                    return { ...media, url };
                  }),
                ),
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

  async findOne(connection: Knex, modelId: number, contentId: number) {
    if (!modelId)
      throw new BadRequestException(['model id must be present in the header']);

    const [model] = await connection(
      constants.database.tables.tenant.models,
    ).where({
      id: modelId,
    });

    if (!model) throw new NotFoundException(['model not found']);

    const [requestedContent] = await connection(
      `m_${model.physical_name}`,
    ).where({
      id: contentId,
    });

    if (!requestedContent) throw new NotFoundException(['content not found']);

    const modelFields = await connection(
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
            return this.mediaService.findOne(connection, id);
          }),
        );
      }

      if (field.type === 7) {
        const [relation_info] = await connection(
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
        const [target_content] = await connection(`m_${target_model}`).where({
          id: target_content_id,
        });

        // Gets relation label corrisponding model_field record
        const [label_mf] = await connection(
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
    connection: Knex,
    modelId: number,
    createContentDto: CreateContentDto,
  ) {
    // Check if model exists
    const [model] = await connection(
      constants.database.tables.tenant.models,
    ).where({
      id: modelId,
    });

    if (!model) {
      throw new NotFoundException(['model not found']);
    }

    // Get all fields of this model
    const modelFields = (
      await connection(constants.database.tables.tenant.model_fields).where({
        model_id: modelId,
      })
    ).map((field) => ModelField.fromJson(field));

    const dataToAdd: DataToAddType = {};
    await Promise.all(
      modelFields.map(async (field) => {
        // checks if the field is required and if it's not present in the dto
        if (!(field.physicalName in createContentDto)) {
          console.log(field, createContentDto[field.physicalName]);
          if (field.required) {
            throw new BadRequestException([
              `${field.physicalName} is a required field`,
            ]);
          }
        }

        const contentData = createContentDto[field.physicalName];
        validateContentDtoField(field, contentData);

        // Do the elaboration based on the field type
        switch (field.typeId) {
          case FieldTypeEnum.TEXT:
          case FieldTypeEnum.FORMATTED_TEXT:
          case FieldTypeEnum.EMAIL:
          case FieldTypeEnum.NUMBER:
          case FieldTypeEnum.DECIMAL_NUMBER:
          case FieldTypeEnum.DATE:
          case FieldTypeEnum.BOOLEAN: {
            dataToAdd[field.physicalName] = {
              field,
              physicalName: field.physicalName,
              value: contentData,
            };
            break;
          }

          case FieldTypeEnum.MEDIA: {
            await validateMediaFieldIds(connection, field, contentData);
            dataToAdd[field.physicalName] = {
              field,
              physicalName: field.physicalName,
              value: contentData,
            };
            break;
          }

          case FieldTypeEnum.HIDDEN_TEXT: {
            try {
              const hash = await bcrypt.hash(contentData, 12);
              dataToAdd[field.physicalName] = {
                field,
                physicalName: field.physicalName,
                value: hash,
              };
            } catch (error) {
              console.log(error);
              throw new InternalServerErrorException(
                'Error during text hashing',
              );
            }
            break;
          }

          case FieldTypeEnum.RELATION: {
            const [relation_definition] = await connection<{
              id: number;
              field_id: number;
            }>(constants.database.tables.tenant.relation_definitions)
              .select(
                'relation_definitions.*',
                'models.physical_name as model_physical_name',
              )
              .join(
                constants.database.tables.tenant.models,
                'relation_definitions.model',
                'models.id',
              )
              .where({
                field_id: field.id,
              });

            dataToAdd[field.physicalName] = await Promise.all(
              (contentData as Array<number>).map(async (value) => {
                const [exists] = await connection(
                  `m_${relation_definition.model_physical_name}`,
                ).where({ id: value });
                if (exists) {
                  return {
                    field,
                    physicalName: field.physicalName,
                    value: {
                      id: value,
                      relation_definition_id: relation_definition.id,
                      populated_model: exists,
                    },
                  };
                } else {
                  throw new NotFoundException([
                    `Content reference not found! (models='${relation_definition.model_physical_name}', id='${value}')`,
                  ]);
                }
              }),
            );
            break;
          }

          default: {
            throw new BadRequestException([
              `${field.physicalName} field type not supported`,
            ]);
          }
        }
      }),
    );

    try {
      const value = await connection.transaction(async (trx) => {
        const dateToAddWithoutRelations: DataToAddType = pickBy(
          dataToAdd,
          (value) => !isArray(value),
        );
        const relationsToAdd: DataToAddType = pickBy(dataToAdd, (value) =>
          isArray(value),
        );

        const data = {};
        Object.keys(dateToAddWithoutRelations).forEach(
          (key) => (data[key] = dateToAddWithoutRelations[key].value),
        );

        const [insertedContent] = await trx(`m_${model.physical_name}`)
          .insert(data)
          .returning('*');

        await Promise.all(
          Object.keys(relationsToAdd).map(async (key) => {
            const rowsToAdd = relationsToAdd[key].map(
              (relation: {
                value: { id: number; relation_definition_id: number };
              }) => ({
                id_1: insertedContent.id,
                id_2: relation.value.id,
                relation_definition_id: relation.value.relation_definition_id,
              }),
            );

            const savedRelationData = await trx(
              constants.database.tables.tenant.relations,
            )
              .insert(rowsToAdd)
              .returning('*');

            insertedContent[key] = savedRelationData;
          }),
        );

        return insertedContent;
      });

      return value;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      console.log(error);
      throw new InternalServerErrorException();
    }
  }

  async update(
    connection: Knex,
    modelId: number,
    contentId: number,
    updateContentDto: UpdateContentDto,
  ) {
    if (!modelId)
      throw new BadRequestException(['model id must be present in the header']);

    if (!contentId)
      throw new BadRequestException([
        'content id must be present in the header',
      ]);

    const [model] = await connection(
      constants.database.tables.tenant.models,
    ).where({
      id: modelId,
    });

    if (!model) throw new NotFoundException(['model not found']);

    const modelFields = await connection(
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
        await validateMediaFieldIds(connection, mf, currentDtoField);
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
    await connection.transaction(async (trx) => {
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

  async remove(connection: Knex, modelId: number, contentId: number) {
    if (!modelId)
      throw new BadRequestException(['model id must be present in the header']);

    const [model] = await connection(
      constants.database.tables.tenant.models,
    ).where({
      id: modelId,
    });

    if (!model) throw new NotFoundException(['model not found']);

    const [deletedContent] = await connection(`m_${model.physical_name}`)
      .del()
      .where({
        id: contentId,
      })
      .returning('*');

    if (!deletedContent) throw new NotFoundException(['content not found']);

    await connection(constants.database.tables.tenant.relations).del().where({
      id_1: deletedContent.id,
    });

    return deletedContent;
  }
}
