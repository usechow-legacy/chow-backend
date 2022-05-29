import { ForbiddenError } from '@casl/ability';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Admin } from 'src/admins/entities/admin.entity';
import { CHECK_ABILITY, RequiredRule } from '../ability/abilities.decorator';
import { AbilityFactory } from '../ability/ability.factory';

@Injectable()
export default class AdminsAuthorizationsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private caslAbilityFactory: AbilityFactory,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const rules = this.reflector.get<RequiredRule[]>(
      CHECK_ABILITY,
      context.getHandler(),
    );

    // Admin with request params
    const idFromParams = parseInt(
      context.switchToHttp().getRequest().params['id'],
    );
    const paramsAdmin = new Admin({ id: idFromParams });

    // Admin from jwt
    const { user }: { user: Admin } = context.switchToHttp().getRequest();
    const admin = user;

    const ability = this.caslAbilityFactory.defineAbility({ admin });

    try {
      rules.forEach((rule) =>
        ForbiddenError.from(ability).throwUnlessCan(rule.action, paramsAdmin),
      );

      return true;
    } catch (error) {
      if (error instanceof ForbiddenError) {
        throw new ForbiddenException();
      }
    }
  }
}
