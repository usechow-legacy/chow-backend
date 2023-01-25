import { ForbiddenError } from '@casl/ability';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Admin } from '../../admins/entities';
import { DatabaseService } from '../../database/database.service';
import { Project } from '../../projects/entities/project.entity';
import { CHECK_ABILITY, RequiredRule } from '../../ability/abilities.decorator';
import { AbilityFactory } from '../../ability/ability.factory';
import constants from '../../constants';

@Injectable()
export class ProjectsAuthorizationGuard implements CanActivate {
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

    const { user } = context.switchToHttp().getRequest();
    const projectsQueryResult = await this.databaseService
      .connection(constants.database.tables.main.project_admins)
      .where({ admin_id: user.id });

    // admin with his projects
    const admin = new Admin({
      id: user.id,
      projects: projectsQueryResult.map((element) => element.physical_name),
    });

    // project from params
    const project = new Project({
      physical_name: context.switchToHttp().getRequest().params[
        'projectPhysicalName'
      ],
    });

    console.log(project);

    const ability = this.caslAbilityFactory.defineAbility({ admin });

    try {
      rules.forEach((rule) =>
        ForbiddenError.from(ability).throwUnlessCan(rule.action, project),
      );

      return true;
    } catch (error) {
      if (error instanceof ForbiddenError) {
        throw new ForbiddenException();
      }
    }
  }
}
