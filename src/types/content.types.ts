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
  value: string;
}>;
