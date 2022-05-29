import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Admin } from 'src/admins/entities/admin.entity';

export const AdminDecorator = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): Admin => {
    const { user }: { user: Admin } = ctx.switchToHttp().getRequest();
    return user;
  },
);
