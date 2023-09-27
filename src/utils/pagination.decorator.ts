import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const PaginationDecorator = createParamDecorator(
  (data: string | null, ctx: ExecutionContext) => {
    const { pagination }: { pagination: { skip: number; limit: number } } = ctx
      .switchToHttp()
      .getRequest();

    const result = {
      skip: pagination?.skip || 0,
      limit: pagination?.limit || 20,
    };

    if (data) return result[data];
    return result;
  },
);
