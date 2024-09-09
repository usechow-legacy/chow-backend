import { NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { Knex } from 'knex';
import { difference } from 'lodash';
import { ModelFieldJsonType } from 'src/models/entities';
import { ContentQueryParams, FilterInput } from '../types/content.types';
import RelationEnum from 'src/lib/types/relation.enum';

export const filtersMapping = {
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

export type BuildQueryInput = {
  knex: Knex;
  project: string;
  model: string;
  fields: Array<ModelFieldJsonType>;
  params: ContentQueryParams;
};
export const buildQuery = ({
  knex,
  project,
  model,
  fields,
  params: { pagination, sorts, filters },
}: BuildQueryInput) => {
  let query = knex.withSchema(project).from(`m_${model}`).select('*');

  const differenceFields = difference(
    sorts.map((sort) => sort.field),
    [...fields.map((field) => field.physical_name), 'id', 'created_at', 'updated_at'],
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

  query.offset(pagination.page * pagination.limit).limit(pagination.limit + 1);

  return query;
};

export const getRelatedContentQuery = async (knex: Knex, project: string, contentId: number, field: number) => {
  const query = knex.withSchema(project);

  query.from('relation_definitions');
  // Join to get the target model
  query.join('models', 'relation_definitions.model', 'models.id');
  // Join to get relations table
  query.join('relations', 'relation_definitions.id', 'relations.relation_definition_id');
  query
    .select('models.physical_name as target_model', 'relations.id_2 as content_id')
    .where('relation_definitions.field_id', field)
    .where('relations.id_1', contentId);

  return query;
};

export const getRelationMetadata = async ({
  connection,
  schema,
  transaction,
  field,
}: {
  connection: Knex;
  schema: string;
  transaction: Knex.Transaction;
  field: string;
}): Promise<{
  id: number;
  source: string;
  target: string;
  type: RelationEnum;
  field: string;
  relationTable: string;
  displayField: string;
}> => {
  const relation = await connection
    .withSchema(schema)
    .transacting(transaction)
    .from('relations')
    .where({ field })
    .first();

  if (!relation) {
    throw new NotFoundException({ message: 'Relation metadata not found', field });
  }

  return {
    id: relation.id,
    source: relation.source_model,
    target: relation.destination_model,
    type: relation.type,
    field: relation.field,
    relationTable: relation.relation_table,
    displayField: relation.display_field,
  };
};

export const addRelationItems = async ({
  connection,
  project,
  transaction,
  item,
  field,
  data,
}: {
  connection: Knex;
  project: string;
  transaction: Knex.Transaction;
  item: number;
  field: string;
  data: Array<number>;
}) => {
  const relation = await getRelationMetadata({ connection, schema: project, transaction, field });

  const addedRelation = await connection
    .withSchema(project)
    .transacting(transaction)
    .into(relation.relationTable)
    .insert(
      data.map((value: number) => ({
        [relation.source]: item,
        [relation.target]: value,
      })),
    )
    .returning('*');

  return addedRelation;
};
