import {
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
  UnprocessableEntityException,
} from '@nestjs/common';
import * as qs from 'qs';
import { Pagination, Sorting } from 'src/types/pagination.types';

export const ContentQueryDecorator = createParamDecorator((data: string | null, ctx: ExecutionContext) => {
  try {
    const req = ctx.switchToHttp().getRequest();

    const params = qs.parse(req.query);

    const { sorting } = Object.keys(params).reduce(
      (acc, key) => {
        if (key !== 'page' && key !== 'limit') {
          if (params[key]['sort']?.toLowerCase() !== 'asc' && params[key]['sort']?.toLowerCase() !== 'desc') {
            throw new UnprocessableEntityException('Invalid sorting order');
          }

          acc['sorting'] = [...acc['sorting'], { field: key, order: params[key]['sort'] }];
        }

        return acc;
      },
      { sorting: [] },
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
      sorting: sorting as Sorting,
    };
  } catch (error) {
    console.log(error);
    throw new InternalServerErrorException('Error parsing query parameters');
  }
});
