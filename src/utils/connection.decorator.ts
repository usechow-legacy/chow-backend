import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Knex } from 'knex';

export type ConnectionDecoratorType = {
  connection: Knex.QueryBuilder;
};

export const ConnectionDecorator = createParamDecorator(
  (
    data: string | null,
    ctx: ExecutionContext,
  ): { connection: Knex.QueryBuilder } => {
    const { connection }: ConnectionDecoratorType = ctx
      .switchToHttp()
      .getRequest();

    return { connection };
  },
);
