import { ForbiddenError } from '@casl/ability';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Media } from '../entities';
import { CHECK_ABILITY, RequiredRule } from '../../ability/abilities.decorator';
import { AbilityFactory } from '../../ability/ability.factory';
import { Admin } from 'src/admins/entities';
import { DatabaseService } from 'src/database/database.service';
import constants from 'src/constants';

@Injectable()
export class MediaAuthorizationsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private caslAbilityFactory: AbilityFactory,
    private databaseService: DatabaseService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const rules = this.reflector.get<RequiredRule[]>(
      CHECK_ABILITY,
      context.getHandler(),
    );

    // Media with request params
    const idFromParams = parseInt(
      context.switchToHttp().getRequest().params['id'],
    );

    const [media] = await this.databaseService
      .connection(constants.database.tables.main.media)
      .select('*')
      .where({ id: idFromParams });
    if (!media) throw new ForbiddenException();

    const paramsMedia = new Media({
      id: idFromParams,
      project: media.project_id,
    });

    // Admin from jwt
    const { user }: { user: Admin } = context.switchToHttp().getRequest();

    const projectsQueryResult = await this.databaseService
      .connection(constants.database.tables.main.project_admins)
      .where({ admin_id: user.id });

    const admin: Admin = {
      ...user,
      projects: projectsQueryResult.map((element) => element.project_id),
    };

    const ability = this.caslAbilityFactory.defineAbility({ admin });

    try {
      rules.forEach((rule) =>
        ForbiddenError.from(ability).throwUnlessCan(rule.action, paramsMedia),
      );

      return true;
    } catch (error) {
      if (error instanceof ForbiddenError) {
        throw new ForbiddenException();
      }
    }
  }
}
