import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const PaginationDecorator = createParamDecorator(
  (data: string | null, ctx: ExecutionContext) => {
    const { pagination }: { pagination: { skip: number; lmit: number } } = ctx
      .switchToHttp()
      .getRequest();
    if (data) return pagination[data];
    return pagination;
  },
);
