import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Project } from 'src/projects/entities';

export type ProjectDecoratorType = {
  project: Project;
};

export const ProjectDecorator = createParamDecorator(
  (data: string | null, ctx: ExecutionContext): ProjectDecoratorType => {
    const { project }: { project: Project } = ctx.switchToHttp().getRequest();

    return { project };
  },
);
