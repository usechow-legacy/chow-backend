import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Knex } from 'knex';

export const ConnectionDecorator = createParamDecorator(
  (data: string | null, ctx: ExecutionContext): Knex => {
    const { connection }: { connection: Knex } = ctx
      .switchToHttp()
      .getRequest();

    return connection;
  },
);
