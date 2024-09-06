import { GetObjectCommand } from '@aws-sdk/client-s3';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { Knex } from 'knex';
import { isArray, pickBy } from 'lodash';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import constants from 'src/constants';
import { FieldTypeEnum } from 'src/constants/fieldTypes';
import { Filters, Pagination, Sorts } from 'src/content/types/content.types';
import { DatabaseService } from 'src/database/database.service';
import { validateInput } from 'src/lib/content';
import ModelEntity, { ModelRaw } from 'src/lib/entities/model.entity';
import { MediaService } from 'src/media/media.service';
import { ModelField, ModelFieldType } from 'src/models/entities';
import { ModelsService } from 'src/models/models.service';
import { Project } from 'src/projects/entities';
import { validateContentDtoField, validateMediaFieldIds } from './content.utils';
import { CreateContentDto, UpdateContentDto } from './dto/index';
import { buildQuery } from './lib/utils';

type DataToAddType = {
  field?: ModelFieldType;
  value?: string | number | boolean | { [key: string]: unknown } | Array<number>;
};

@Injectable()
export class ContentService {
  constructor(
    private databaseService: DatabaseService,
    private modelsService: ModelsService,
    private mediaService: MediaService,
    private configService: ConfigService,
    @InjectPinoLogger(ContentService.name)
    private readonly logger: PinoLogger,
  ) {}

  async findAllByRelationId(
    project: Project,
    fieldPhysicalName: string,
    pagination: Pagination,
    sorts: Sorts,
    filters: Filters,
  ) {
    const [model] = await this.databaseService.connection
      .withSchema(project.physical_name)
      .from('relations')
      .join('models', 'relations.destination_model', 'models.physical_name')
      .select('models.*')
      .where({
        field: fieldPhysicalName,
      });

    if (!model) throw new NotFoundException(['fieldPhysicalName provided not found in relations']);

    return this.findAll(project, model.physical_name, pagination, sorts, filters);
  }

  async findAll(project: Project, modelPhysicalName: string, pagination: Pagination, sorts: Sorts, filters: Filters) {
    if (!modelPhysicalName) throw new BadRequestException(['model must be present in the header']);
    const model = await this.modelsService.findOne(project, modelPhysicalName);

    let content = await buildQuery({
      knex: this.databaseService.connection,
      project: project.physical_name,
      model: model.physical_name,
      fields: model.fields,
      params: { pagination, sorts, filters },
    });

    let hasMore = false;
    if (content.length > pagination.limit) {
      content.pop();
      hasMore = true;
    }

    for (const field of model.fields) {
      if (field.type === FieldTypeEnum.RELATION) {
        for (const contentRow of content) {
          const [relation] = await this.databaseService.connection
            .withSchema(project.physical_name)
            .from('relations')
            .where({ field: field.physical_name });

          const relatedContent = await this.databaseService.connection
            .withSchema(project.physical_name)
            .from(relation.relation_table)
            .join(
              `m_${relation.destination_model}`,
              `m_${relation.destination_model}.id`,
              `${relation.relation_table}.${relation.destination_model}`,
            )
            .where({ [`${relation.relation_table}.${modelPhysicalName}`]: contentRow.id })
            .select(`m_${relation.destination_model}.*`);
          contentRow[field.physical_name] = { display_field: relation.display_field, values: relatedContent };
        }
      }
    }

    content = content.map(async (row) => {
      let newRow = { ...row };
      await Promise.all(
        model.fields.map(async (field) => {
          if (field.type === FieldTypeEnum.MEDIA) {
            if (row[field.physical_name] === null) {
              newRow = { ...newRow, [field.physical_name]: [] };
            } else {
              const medias = await this.databaseService.connection
                .withSchema(project.physical_name)
                .from('media')
                .select('*')
                .whereIn('media.id', row[field.physical_name]);

              newRow = {
                ...newRow,
                [field.physical_name]: await Promise.all(
                  medias.map(async (media) => {
                    const url = await this.mediaService.getPresignedUrl(
                      new GetObjectCommand({
                        Bucket: this.configService.get<string>('spaces.bucket'),
                        Key: `projects/${project.physical_name}/media/${media.resource_name}`,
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

    const [totalItems] = await this.databaseService.connection
      .withSchema(project.physical_name)
      .from(`m_${model.physical_name}`)
      .count('id');

    try {
      return {
        data: await Promise.all(content),
        pagination: {
          ...pagination,
          has_more: hasMore,
          total: totalItems.count,
          prev:
            pagination.page > 0
              ? `${this.configService.get('host')}/v1/content?page=${pagination.page - 1}&limit=${pagination.limit}`
              : null,
          next: hasMore
            ? `${this.configService.get('host')}/v1/content?page=${pagination.page + 1}&limit=${pagination.limit}`
            : null,
        },
      };
    } catch (error) {
      this.logger.error(error);
      throw new InternalServerErrorException();
    }
  }

  /**
   * Retrieves a single piece of content for a given model and content id.
   *
   * @param project - The project for which the content is being retrieved.
   * @param modelPhysicalName - The physical name of the model for which the content is being retrieved.
   * @param contentId - The id of the content to be retrieved.
   *
   * @returns The requested content, including any related content.
   *
   * @throws BadRequestException - If the model name is not provided or if the content id is not provided.
   * @throws NotFoundException - If the model is not found or if the content is not found.
   */
  async findOne(project: Project, modelPhysicalName: string, contentId: number) {
    this.logger.info({
      context: 'content.service, findOne',
      message: `Fetching a single item from: ${modelPhysicalName}`,
      data: { project, modelPhysicalName, contentId },
    });

    // Get the model and throw an error if it's not found
    if (!modelPhysicalName) throw new BadRequestException(['model id must be present in the header']);
    const model = await this.modelsService.findOne(project, modelPhysicalName);

    this.logger.info({
      context: 'content.service, findOne',
      message: `Found a single item: ${modelPhysicalName}`,
      data: { model },
    });

    // Get the content and throw an error if it's not found
    const [requestedContent] = await this.databaseService.connection
      .withSchema(project.physical_name)
      .from(`m_${model.physical_name}`)
      .where({
        id: contentId,
      });
    if (!requestedContent) {
      this.logger.info({
        context: 'content.service, findOne',
        message: `Content not found for: ${modelPhysicalName}`,
        data: { contentId },
      });
      throw new NotFoundException(['content not found']);
    }

    this.logger.info({
      context: 'content.service, findOne',
      message: `Retrieved a single item: ${modelPhysicalName}`,
      data: { requestedContent },
    });

    for (const field of model.fields) {
      if (field.type === FieldTypeEnum.MEDIA) {
        // If field is null, skip
        if (requestedContent[field.physical_name] === null) {
          requestedContent[field.physical_name] = [];
          continue;
        }

        // Loop through the array of media ids and get the media
        requestedContent[field.physical_name] = await Promise.all(
          requestedContent[field.physical_name].map(async (id: number) => {
            return this.mediaService.findOne(this.databaseService.connection, project, id);
          }),
        );
      }

      if (field.type === FieldTypeEnum.RELATION) {
        // Get the related content
        const relatedContent = await this.databaseService.connection
          .withSchema(project.physical_name)
          .from(field.relation.relation_table)
          .select(`m_${field.relation.destination_model}.*`)
          .join(
            `m_${field.relation.destination_model}`,
            `m_${field.relation.destination_model}.id`,
            `${field.relation.relation_table}.${field.relation.destination_model}`,
          )
          .where({ [model.physical_name]: requestedContent.id });

        requestedContent[field.physical_name] = relatedContent;
      }
    }

    this.logger.info({
      context: 'content.service, findOne',
      message: 'Finished fetching related content',
      data: { requestedContent },
    });

    return requestedContent;
  }

  /**
   * Creates a new piece of content for a given model.
   *
   * @param project - The project for which the content is being created.
   * @param modelPhysicalName - The physical name of the model for which the content is being created.
   * @param createContentDto - The data for the new content.
   *
   * @returns The newly created content, including any related content.
   *
   * @throws BadRequestException - If the model name is not provided or if the content data is invalid.
   * @throws NotFoundException - If the model is not found.
   * @throws InternalServerErrorException - If there is an error during the creation of the content.
   */
  async create(project: Project, modelPhysicalName: string, createContentDto: CreateContentDto) {
    this.logger.info({
      context: 'content.service, create',
      message: `Creating content for model: ${modelPhysicalName}`,
      data: { project, modelPhysicalName, createContentDto },
    });

    // Get model
    const model = (await this.modelsService.findOne(project, modelPhysicalName)) as ModelRaw;
    this.logger.info({
      context: 'content.service, create',
      message: 'Found model',
      data: { model },
    });

    // Validate and format data
    const { fields, relations } = await validateInput(
      ModelEntity.fromJson(model).fields,
      createContentDto as Record<string, unknown>,
      this.databaseService.connection,
      project.physical_name,
      this.logger,
    );
    this.logger.info({
      context: 'content.service, create',
      message: 'Data validated and formatted',
      data: { fields, relations },
    });

    // Add content row
    const [addeditem] = await this.databaseService.connection
      .withSchema(project.physical_name)
      .into(`m_${model.physical_name}`)
      .insert(fields)
      .returning('*');
    this.logger.info({
      context: 'content.service, create',
      message: 'Content added',
      data: { addeditem },
    });

    // Add relations
    const addedRelations: Record<string, { model: string; items: Array<number> }> = {};
    for (const relation of relations) {
      if (!Array.isArray(addedRelations[relation.field]?.items)) {
        addedRelations[relation.field] = { model: relation.destination, items: [] };
      }

      const [currentAddedRelation] = await this.databaseService.connection
        .withSchema(project.physical_name)
        .into(relation.table)
        .insert({ [relation.source]: addeditem.id, [relation.destination]: relation.value })
        .returning(relation.destination);

      addedRelations[relation.field].items = [
        ...addedRelations[relation.field].items,
        currentAddedRelation[relation.destination],
      ];
    }
    this.logger.info({
      context: 'content.service, create',
      message: 'Relations added',
      data: { addedRelations },
    });

    // Get related content
    const relatedValues = {};
    for (const [key, value] of Object.entries(addedRelations)) {
      const records = await this.databaseService.connection
        .withSchema(project.physical_name)
        .from(`m_${value.model}`)
        .whereIn('id', value.items);

      relatedValues[key] = records;
    }
    this.logger.info({
      context: 'content.service, create',
      message: 'Related content fetched',
      data: { relatedValues },
    });

    return { ...addeditem, ...relatedValues };
  }

  async update(
    connection: Knex,
    project: Project,
    modelPhysicalName: string,
    contentId: number,
    updateContentDto: UpdateContentDto,
  ) {
    if (!modelPhysicalName) throw new BadRequestException(['model name must be present in the url']);

    if (!contentId) throw new BadRequestException(['content id must be present in url']);

    if (isNaN(contentId)) {
      throw new BadRequestException(['content id must be a number']);
    }

    const [model] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.models)
      .where({
        physical_name: modelPhysicalName,
      });

    if (!model) throw new NotFoundException(['model not found']);

    const [content] = await connection
      .withSchema(project.physical_name)
      .from(`m_${model.physical_name}`)
      .where({ id: contentId });

    if (!content) throw new NotFoundException(['content not found']);

    const modelFields = (
      await connection.withSchema(project.physical_name).from(constants.database.tables.tenant.model_fields).where({
        model_id: model.id,
      })
    ).map((field) => ModelField.fromJson(field));

    const dataToAdd: DataToAddType = {};
    await Promise.all(
      modelFields.map(async (field) => {
        const contentData = updateContentDto[field.physicalName];
        if (contentData == undefined) return;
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
            await validateMediaFieldIds(connection.withSchema(project.physical_name), field, contentData);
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
              throw new InternalServerErrorException('Error during text hashing');
            }
            break;
          }

          case FieldTypeEnum.RELATION: {
            const [relation_definition] = await connection
              .withSchema(project.physical_name)
              .from<{
                id: number;
                field_id: number;
              }>(constants.database.tables.tenant.relation_definitions)
              .select('relation_definitions.*', 'models.physical_name as model_physical_name')
              .join(constants.database.tables.tenant.models, 'relation_definitions.model', 'models.id')
              .where({
                field_id: field.id,
              });

            if (!isArray(contentData) || !contentData.every(Number.isInteger))
              throw new BadRequestException(['relation field value must be an array of integers']);

            if (relation_definition.relation_type !== 'NxN' && contentData.length != 1)
              throw new UnprocessableEntityException(
                'in 1xN and 1x1 relations fields, only array of length 1 are accepted',
              );

            const hasDuplicates = contentData.length !== new Set(contentData).size;

            if (hasDuplicates)
              throw new UnprocessableEntityException('relations fields array cannot contain duplicates');

            dataToAdd[field.physicalName] = await Promise.all(
              (contentData as Array<number>).map(async (value) => {
                const [exists] = await connection
                  .withSchema(project.physical_name)
                  .from(`m_${relation_definition.model_physical_name}`)
                  .where({ id: value });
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
            throw new BadRequestException([`${field.physicalName} field type not supported`]);
          }
        }
      }),
    );

    if (!Object.keys(dataToAdd).length) throw new BadRequestException(['no valid fields provided']);

    try {
      const value = await connection.transaction(async (trx) => {
        const dateToAddWithoutRelations: DataToAddType = pickBy(dataToAdd, (value) => !isArray(value));
        const relationsToAdd: DataToAddType = pickBy(dataToAdd, (value) => isArray(value));

        const data = {};
        Object.keys(dateToAddWithoutRelations).forEach((key) => (data[key] = dateToAddWithoutRelations[key].value));

        let updatedContent = {};

        if (data && Object.keys(data).length > 0) {
          const rowsAdded = await trx
            .withSchema(project.physical_name)
            .table(`m_${model.physical_name}`)
            .update(data)
            .where({ id: contentId })
            .returning('*');

          updatedContent = rowsAdded[0];
        }

        if (!updatedContent && Object.keys(updatedContent).length === 0 && !data && Object.keys(data).length === 0)
          throw new NotFoundException(['content to be updated not found']);

        await Promise.all(
          Object.keys(relationsToAdd).map(async (key) => {
            const currentField = modelFields.find((field) => field.physicalName === key);

            const foundRelations = await trx
              .withSchema(project.physical_name)
              .from(constants.database.tables.tenant.relations)
              .select('relations.id')
              .join(
                constants.database.tables.tenant.relation_definitions,
                'relations.relation_definition_id',
                'relation_definitions.id',
              )
              .where('relations.id_1', contentId)
              .where('relation_definitions.field_id', currentField.id);

            await trx
              .withSchema(project.physical_name)
              .from(constants.database.tables.tenant.relations)
              .del()
              .whereIn(
                'id',
                foundRelations.map((foundElement) => foundElement.id),
              );

            const rowsToAdd = relationsToAdd[key].map(
              (relation: { value: { id: number; relation_definition_id: number } }) => ({
                id_1: contentId,
                id_2: relation.value.id,
                relation_definition_id: relation.value.relation_definition_id,
              }),
            );

            let populatedValues = [];

            if (rowsToAdd.length > 0) {
              await trx
                .withSchema(project.physical_name)
                .into(constants.database.tables.tenant.relations)
                .insert(rowsToAdd);

              const [modelName] = await trx
                .withSchema(project.physical_name)
                .from(constants.database.tables.tenant.relations)
                .select('physical_name')
                .leftJoin(
                  constants.database.tables.tenant.relation_definitions,
                  'relations.relation_definition_id',
                  'relation_definitions.id',
                )
                .leftJoin(constants.database.tables.tenant.models, 'relation_definitions.model', 'models.id')
                .where('relations.id_1', contentId);

              populatedValues = await trx
                .withSchema(project.physical_name)
                .from(`m_${modelName.physical_name}`)
                .leftJoin(
                  constants.database.tables.tenant.relations,
                  'relations.id_2',
                  `m_${modelName.physical_name}.id`,
                )
                .leftJoin(
                  constants.database.tables.tenant.relation_definitions,
                  'relations.relation_definition_id',
                  'relation_definitions.id',
                )
                .select(`m_${modelName.physical_name}.*`)
                .where('relations.id_1', contentId)
                .where('relation_definitions.field_id', currentField.id);
            }

            updatedContent[key] = populatedValues;
          }),
        );

        await Promise.all(
          modelFields.map(async (field) => {
            if (field.typeId === FieldTypeEnum.MEDIA) {
              if (
                !updatedContent[field.physicalName] ||
                !isArray(updatedContent[field.physicalName]) ||
                updatedContent[field.physicalName].length === 0
              ) {
                updatedContent[field.physicalName] = [];
              } else {
                updatedContent[field.physicalName] = await Promise.all(
                  updatedContent[field.physicalName].map(async (id: number) => {
                    return await this.mediaService.findOne(connection, project, id);
                  }),
                );
              }
            }
          }),
        );

        return updatedContent;
      });

      return value;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error(error);
      throw new InternalServerErrorException();
    }
  }

  async remove(connection: Knex, project: Project, modelPhysicalName: string, contentId: number) {
    if (!modelPhysicalName) throw new BadRequestException(['model name must be present in the url']);

    const [model] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.models)
      .where({
        physical_name: modelPhysicalName,
      });

    if (!model) throw new NotFoundException(['model not found']);

    const [deletedContent] = await connection
      .withSchema(project.physical_name)
      .from(`m_${model.physical_name}`)
      .del()
      .where({
        id: contentId,
      })
      .returning('*');

    if (!deletedContent) throw new NotFoundException(['content not found']);

    // TODO: elimina righe di altre relazioni
    // await connection.withSchema(project.physical_name).from(constants.database.tables.tenant.relations).del().where({
    //   id_1: deletedContent.id,
    // });

    return deletedContent;
  }
}
