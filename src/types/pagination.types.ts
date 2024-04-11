import { FastifyRequest } from 'fastify';

export type Pagination = {
  page: number;
  limit: number;
};

export interface PaginationRequest extends FastifyRequest {
  pagination: Pagination;
  query: {
    page: string;
    limit: string;
  };
}
