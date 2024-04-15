import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import constants from 'src/constants';
import { validateContentDtoField, validateMediaFieldIds } from './content.utils';
import { CreateContentDto, UpdateContentDto } from './dto/index';
import { MediaService } from 'src/media/media.service';
import * as bcrypt from 'bcrypt';
import { Knex } from 'knex';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';
import { FieldTypeEnum } from 'src/constants/fieldTypes';
import { ModelField, ModelFieldType } from 'src/models/entities';
import { difference, isArray, pickBy } from 'lodash';
import { Project } from 'src/projects/entities';
import { Filters, Pagination, Sorts } from 'src/types/pagination.types';

type DataToAddType = {
  field?: ModelFieldType;
  value?: string | number | boolean | { [key: string]: unknown } | Array<number>;
};

type FilterInput = {
  query: Knex;
  field: string;
  value: string;
};

const filtersMapping = {
  eq: (input: FilterInput) => input.query.where(input.field, input.value),
  neq: (input: FilterInput) => input.query.whereNot(input.field, input.value),
  co: (input: FilterInput) => input.query.where(input.field, 'like', `%${input.value}%`),
  nco: (input: FilterInput) => input.query.whereNot(input.field, 'like', `%${input.value}%`),
  sw: (input: FilterInput) => input.query.where(input.field, 'like', `${input.value}%`),
  ew: (input: FilterInput) => input.query.where(input.field, 'like', `%${input.value}`),
  ex: (input: FilterInput) =>
    input.value === 'true' ? input.query.whereNotNull(input.field) : input.query.whereNull(input.field),
  gt: (input: FilterInput) => input.query.where(input.field, '>', input.value),
  gte: (input: FilterInput) => input.query.where(input.field, '>=', input.value),
  lt: (input: FilterInput) => input.query.where(input.field, '<', input.value),
  lte: (input: FilterInput) => input.query.where(input.field, '<=', input.value),
};

@Injectable()
export class ContentService {
  constructor(
    private mediaService: MediaService,
    private configService: ConfigService,
  ) {}

  async findAllByRelationId(
    connection: Knex,
    project: Project,
    modelFieldId: number,
    pagination: Pagination,
    sorts: Sorts,
    filters: Filters,
  ) {
    const [model] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.relation_definitions)
      .select('models.id')
      .where({
        field_id: modelFieldId,
      })
      .join(constants.database.tables.tenant.models, 'relation_definitions.model', 'models.id');

    if (!model) throw new NotFoundException(['model-field id provided not found in relations']);

    return this.findAll(connection, project, model.id, pagination, sorts, filters);
  }

  async findAll(
    connection: Knex,
    project: Project,
    modelId: number,
    pagination: Pagination,
    sorts: Sorts,
    filters: Filters,
  ) {
    if (!modelId) throw new BadRequestException(['model id must be present in the header']);

    const [model] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.models)
      .where({
        id: modelId,
      });

    if (!model) throw new NotFoundException(['model not found']);

    const modelFields = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.model_fields)
      .where({
        model_id: modelId,
      });

    let query = connection
      .withSchema(project.physical_name)
      .from(`m_${model.physical_name}`)
      .select('*')
      .offset(pagination.page * pagination.limit)
      .limit(pagination.limit + 1);

    const differenceFields = difference(
      sorts.map((sort) => sort.field),
      [...modelFields.map((field) => field.physical_name), 'id', 'created_at', 'updated_at'],
    );

    if (differenceFields.length > 0) {
      throw new UnprocessableEntityException(differenceFields, 'Sorting field not found in model fields');
    }
    if (sorts.length > 0) {
      sorts.forEach((sort) => {
        query = query.orderBy(sort.field, sort.order.toLowerCase());
      });
    } else {
      query = query.orderBy('id', 'asc');
    }

    filters.forEach((filter) => {
      const action = filtersMapping[filter.filter];
      if (!action) {
        throw new UnprocessableEntityException([`filter '${filter.filter}' not supported`]);
      }

      action({ query, field: filter.field, value: filter.value });
    });

    let contents = await query;

    let hasMore = false;
    if (contents.length > pagination.limit) {
      contents.pop();
      hasMore = true;
    }

    for (const field of modelFields) {
      // If this field contains a relation (type 7) get the content linked
      if (field.type === FieldTypeEnum.RELATION) {
        for (const contentRow of contents) {
          const data = await connection
            .withSchema(project.physical_name)
            .from(constants.database.tables.tenant.relation_definitions)
            .select(
              'relations.id_1 as content_id',
              'relations.id_2 as element_id',
              'models.physical_name as model_physical_name',
              'models.logical_name as model_logical_name',
              'model_fields.physical_name as label_field_physical_name',
            )
            .join(
              constants.database.tables.tenant.relations,
              'relation_definitions.id',
              'relations.relation_definition_id',
            )
            .leftJoin(constants.database.tables.tenant.models, 'relation_definitions.model', 'models.id')
            .join(
              constants.database.tables.tenant.model_fields,
              'relation_definitions.relation_label_field_id',
              'model_fields.id',
            )
            .where('relations.id_1', contentRow.id)
            .where('relation_definitions.field_id', field.id);

          if (data.length === 0) continue;
          const relatedElements = await connection
            .withSchema(project.physical_name)
            .from(`m_${data[0].model_physical_name}`)
            .select('*')
            .whereIn(
              'id',
              data.map((d) => d.element_id),
            );

          contentRow[field.physical_name] = {
            label: data[0].label_field_physical_name,
            values: relatedElements,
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
              const medias = await connection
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

    try {
      return {
        data: await Promise.all(contents),
        pagination: {
          ...pagination,
          has_more: hasMore,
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
      console.log(error);
      throw new InternalServerErrorException();
    }
  }

  async findOne(connection: Knex, project: Project, modelId: number, contentId: number) {
    if (!modelId) throw new BadRequestException(['model id must be present in the header']);

    const [model] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.models)
      .where({
        id: modelId,
      });

    if (!model) throw new NotFoundException(['model not found']);

    const [requestedContent] = await connection
      .withSchema(project.physical_name)
      .from(`m_${model.physical_name}`)
      .where({
        id: contentId,
      });

    if (!requestedContent) throw new NotFoundException(['content not found']);

    const modelFields = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.model_fields)
      .where({
        model_id: modelId,
      });

    for (const field of modelFields) {
      if (field.type === FieldTypeEnum.MEDIA) {
        // If field is null, skip
        if (requestedContent[field.physical_name] === null) {
          return;
        }

        // Loop through the array of media ids and get the media
        requestedContent[field.physical_name] = await Promise.all(
          requestedContent[field.physical_name].map(async (id: number) => {
            return this.mediaService.findOne(connection, project, id);
          }),
        );
      }

      if (field.type === FieldTypeEnum.RELATION) {
        const data = await connection
          .withSchema(project.physical_name)
          .from(constants.database.tables.tenant.relation_definitions)
          .select(
            'relations.id_1 as content_id',
            'relations.id_2 as element_id',
            'models.physical_name as model_physical_name',
            'models.logical_name as model_logical_name',
            'model_fields.physical_name as label_field_physical_name',
          )
          .join(
            constants.database.tables.tenant.relations,
            'relation_definitions.id',
            'relations.relation_definition_id',
          )
          .leftJoin(constants.database.tables.tenant.models, 'relation_definitions.model', 'models.id')
          .join(
            constants.database.tables.tenant.model_fields,
            'relation_definitions.relation_label_field_id',
            'model_fields.id',
          )
          .where('relations.id_1', contentId)
          .where('relation_definitions.field_id', field.id);

        if (data.length === 0) continue;
        const relatedElements = await connection
          .withSchema(project.physical_name)
          .from(`m_${data[0].model_physical_name}`)
          .select('*')
          .whereIn(
            'id',
            data.map((d) => d.element_id),
          );

        requestedContent[field.physical_name] = {
          label: data[0].label_field_physical_name,
          values: relatedElements,
        };
      }
    }

    return requestedContent;
  }

  async create(connection: Knex, project: Project, modelId: number, createContentDto: CreateContentDto) {
    // Check if model exists
    const [model] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.models)
      .where({
        id: modelId,
      });

    if (!model) {
      throw new NotFoundException(['model not found']);
    }

    // Get all fields of this model
    const modelFields = (
      await connection.withSchema(project.physical_name).from(constants.database.tables.tenant.model_fields).where({
        model_id: modelId,
      })
    ).map((field) => ModelField.fromJson(field));

    const dataToAdd: DataToAddType = {};
    await Promise.all(
      modelFields.map(async (field) => {
        // checks if the field is required and if it's not present in the dto
        if (!(field.physicalName in createContentDto)) {
          if (field.required) {
            throw new BadRequestException([`${field.physicalName} is a required field`]);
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

    try {
      const value = await connection.transaction(async (trx) => {
        const dateToAddWithoutRelations: DataToAddType = pickBy(dataToAdd, (value) => !isArray(value));
        const relationsToAdd: DataToAddType = pickBy(dataToAdd, (value) => isArray(value));

        const data = {};
        Object.keys(dateToAddWithoutRelations).forEach((key) => (data[key] = dateToAddWithoutRelations[key].value));

        const [insertedContent] = await trx
          .withSchema(project.physical_name)
          .into(`m_${model.physical_name}`)
          .insert(data)
          .returning('*');

        await Promise.all(
          Object.keys(relationsToAdd).map(async (key) => {
            const rowsToAdd = relationsToAdd[key].map(
              (relation: { value: { id: number; relation_definition_id: number } }) => ({
                id_1: insertedContent.id,
                id_2: relation.value.id,
                relation_definition_id: relation.value.relation_definition_id,
              }),
            );

            const savedRelationData = await trx
              .withSchema(project.physical_name)
              .into(constants.database.tables.tenant.relations)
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
    project: Project,
    modelId: number,
    contentId: number,
    updateContentDto: UpdateContentDto,
  ) {
    if (!modelId) throw new BadRequestException(['model id must be present in the header']);

    if (!contentId) throw new BadRequestException(['content id must be present in the header']);

    if (isNaN(contentId)) {
      throw new BadRequestException(['content id must be a number']);
    }

    const [model] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.models)
      .where({
        id: modelId,
      });

    if (!model) throw new NotFoundException(['model not found']);

    const [content] = await connection
      .withSchema(project.physical_name)
      .from(`m_${model.physical_name}`)
      .where({ id: contentId });

    if (!content) throw new NotFoundException(['content not found']);

    const modelFields = (
      await connection.withSchema(project.physical_name).from(constants.database.tables.tenant.model_fields).where({
        model_id: modelId,
      })
    ).map((field) => ModelField.fromJson(field));

    const dataToAdd: DataToAddType = {};
    await Promise.all(
      modelFields.map(async (field) => {
        const contentData = updateContentDto[field.physicalName];
        if (!contentData) return;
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

        console.log(updatedContent);

        if (!updatedContent && Object.keys(updatedContent).length === 0 && !data && Object.keys(data).length === 0)
          throw new NotFoundException(['content to be updated not found']);

        await Promise.all(
          Object.keys(relationsToAdd).map(async (key) => {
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
              .where('relation_definitions.field_id', relationsToAdd[key][0].field.id);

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

            const populatedValues = await trx
              .withSchema(project.physical_name)
              .from(`m_${modelName.physical_name}`)
              .leftJoin(constants.database.tables.tenant.relations, 'relations.id_2', `m_${modelName.physical_name}.id`)
              .leftJoin(
                constants.database.tables.tenant.relation_definitions,
                'relations.relation_definition_id',
                'relation_definitions.id',
              )
              .select(`m_${modelName.physical_name}.*`)
              .where('relations.id_1', contentId)
              .where('relation_definitions.field_id', relationsToAdd[key][0].field.id);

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
                    console.log(await this.mediaService.findOne(connection, project, id));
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
      console.log({ message: 'ERRORE_UPDATE', error });
      throw new InternalServerErrorException();
    }
  }

  async remove(connection: Knex, project: Project, modelId: number, contentId: number) {
    if (!modelId) throw new BadRequestException(['model id must be present in the header']);

    const [model] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.models)
      .where({
        id: modelId,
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

    await connection.withSchema(project.physical_name).from(constants.database.tables.tenant.relations).del().where({
      id_1: deletedContent.id,
    });

    return deletedContent;
  }
}
