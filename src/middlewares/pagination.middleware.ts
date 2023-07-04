import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { clamp } from 'lodash';

interface PaginationRequest extends Request {
  pagination: object;
}

@Injectable()
export class PaginationMiddleware implements NestMiddleware {
  use(req: PaginationRequest, res: Response, next: NextFunction) {
    let skip;
    let limit;

    if (!req.query.skip || Number.isNaN(+req.query.skip)) skip = 1;
    else {
      skip = +req.query.skip;
      skip = clamp(skip, 1, 999);
    }
    if (!req.query.limit || Number.isNaN(+req.query.limit)) limit = 20;
    else {
      limit = +req.query.limit;
      limit = clamp(limit, 1, 100);
    }

    req.pagination = {
      skip,
      limit,
    };
    next();
  }
}
