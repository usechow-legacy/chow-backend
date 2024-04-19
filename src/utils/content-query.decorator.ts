import {
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
  UnprocessableEntityException,
} from '@nestjs/common';
import * as qs from 'qs';
import { Filters, Pagination, Sorts } from 'src/content/types/content.types';

export const ContentQueryDecorator = createParamDecorator((data: string | null, ctx: ExecutionContext) => {
  try {
    const req = ctx.switchToHttp().getRequest();
    const params = qs.parse(req.query);

    const { sorts, filters } = Object.keys(params).reduce(
      (acc, key) => {
        if (key !== 'page' && key !== 'limit') {
          const { sorting, filters } = buildSortsAndFilters(key, params[key]);

          acc['sorts'] = [...acc['sorts'], ...sorting];
          acc['filters'] = [...acc['filters'], ...filters];
        }

        return acc;
      },
      { sorts: [], filters: [] },
    );

    const page = Number.parseInt(params.page as string);
    const limit = Number.parseInt(params.limit as string);

    if (params.offset || params.limit) {
      if (isNaN(page) || isNaN(limit) || page < 0 || limit < 1) {
        throw new UnprocessableEntityException('Invalid pagination parameters');
      }
      if (limit > 50) {
        throw new UnprocessableEntityException('Limit must be less than 50');
      }
    }

    return {
      pagination: { page: page || 0, limit: limit || 20 } as Pagination,
      sorts: sorts as Sorts,
      filters: filters as Filters,
    };
  } catch (error) {
    console.log(error);
    throw new InternalServerErrorException('Error parsing query parameters');
  }
});

const buildSortsAndFilters = (key: string, params: string | qs.ParsedQs | string[] | qs.ParsedQs[]) => {
  const { sorting, filters } = Object.keys(params).reduce(
    (acc, filterKey) => {
      if (filterKey === 'sort') {
        if (params[filterKey]?.toLowerCase() !== 'asc' && params[filterKey]?.toLowerCase() !== 'desc') {
          throw new UnprocessableEntityException('Invalid sorting order');
        }

        acc.sorting = [...acc.sorting, { field: key, order: params[filterKey] }];
      } else {
        acc.filters = [...acc.filters, { field: key, filter: filterKey, value: params[filterKey] }];
      }

      return acc;
    },
    { sorting: [], filters: [] },
  );

  return { sorting, filters };
};
