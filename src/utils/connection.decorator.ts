import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Knex } from 'knex';
import { Project } from 'src/projects/entities';

export type ConnectionDecoratorType = {
  connection: Knex;
  project: Project;
};

export const ConnectionDecorator = createParamDecorator(
  (data: string | null, ctx: ExecutionContext): ConnectionDecoratorType => {
    const { connection, project }: ConnectionDecoratorType = ctx
      .switchToHttp()
      .getRequest();

    return { connection, project };
  },
);
