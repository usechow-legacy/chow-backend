import { Knex } from 'knex';

export type Pagination = {
  page: number;
  limit: number;
};

export type Sorts = Array<{
  field: string;
  order: 'ASC' | 'DESC';
}>;

export type Filters = Array<{
  field: string;
  filter: string;
  value: string | number | boolean;
}>;

export type FilterInput = {
  query: Knex;
  field: string;
  value: string | number | boolean;
};
