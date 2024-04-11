import { createParamDecorator, ExecutionContext, UnprocessableEntityException } from '@nestjs/common';
import * as qs from 'qs';
import { Pagination, PaginationRequest } from 'src/types/pagination.types';

export const PaginationDecorator = createParamDecorator((data: string | null, ctx: ExecutionContext) => {
  const req = ctx.switchToHttp().getRequest() as PaginationRequest;

  const params = qs.parse(req.query);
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

  return { page: page || 0, limit: limit || 20 } as Pagination;
});
