import { UnprocessableEntityException } from '@nestjs/common';
import { Knex } from 'knex';
import { difference } from 'lodash';
import { ModelFieldJsonType } from 'src/models/entities';
import { FilterInput, Filters, Pagination, Sorts } from '../types/content.types';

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
  pagination: Pagination;
  sorts: Sorts;
  filters: Filters;
};
export const buildQuery = ({ knex, project, model, fields, pagination, sorts, filters }: BuildQueryInput) => {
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
