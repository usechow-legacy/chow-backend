import { Injectable, NestMiddleware } from '@nestjs/common';
import { FastifyRequest, FastifyReply } from 'fastify';
import { clamp } from 'lodash';

interface PaginationRequest extends FastifyRequest {
  pagination: object;
  query: {
    skip: string;
    limit: string;
  };
}

@Injectable()
export class PaginationMiddleware implements NestMiddleware {
  use(req: PaginationRequest, res: FastifyReply, next: () => void) {
    let skip;
    let limit;

    if (!req.query.skip || Number.isNaN(+req.query.skip)) skip = 0;
    else {
      skip = +req.query.skip;
      skip = clamp(skip, 0, 999);
    }
    if (!req.query.limit || Number.isNaN(+req.query.limit)) limit = 20;
    else {
      limit = +req.query.limit;
      limit = clamp(limit, 1, 50);
    }

    req.pagination = {
      skip,
      limit,
    };
    next();
  }
}
