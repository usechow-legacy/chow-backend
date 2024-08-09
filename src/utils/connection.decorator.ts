import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Knex } from 'knex';

export type ConnectionDecoratorType = {
  connection: Knex;
};

export const ConnectionDecorator = createParamDecorator(
  (data: string | null, ctx: ExecutionContext): ConnectionDecoratorType => {
    const { knex }: { knex: Knex } = ctx.switchToHttp().getRequest();

    return { connection: knex };
  },
);
