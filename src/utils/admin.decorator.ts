import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Admin } from '../admins/entities';

export const AdminDecorator = createParamDecorator(
  (data: string | null, ctx: ExecutionContext): Admin => {
    const { user }: { user: Admin } = ctx.switchToHttp().getRequest();
    if (data) return user[data];
    return user;
  },
);
