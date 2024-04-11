import { FastifyRequest } from 'fastify';

export type Pagination = {
  offset: number;
  limit: number;
};

export interface PaginationRequest extends FastifyRequest {
  pagination: Pagination;
  query: {
    offset: string;
    limit: string;
  };
}
