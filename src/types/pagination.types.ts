export type Pagination = {
  page: number;
  limit: number;
};

export type Sorting = Array<{
  field: string;
  order: 'ASC' | 'DESC';
}>;
