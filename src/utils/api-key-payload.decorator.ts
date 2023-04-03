import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { APIKey } from 'src/settings/entities';

export const ApiKeyPayloadDecorator = createParamDecorator(
  (data: string | null, ctx: ExecutionContext): APIKey => {
    const { user }: { user: APIKey } = ctx.switchToHttp().getRequest();
    const payload = user.payload;

    if (data) return payload[data];
    return payload;
  },
);
