import { ForbiddenError } from '@casl/ability';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Admin } from 'src/admin/entities/admin.entity';
import { DatabaseService } from 'src/database/database.service';
import { Project } from 'src/projects/entities/project.entity';
import { CHECK_ABILITY, RequiredRule } from '../ability/abilities.decorator';
import { AbilityFactory } from '../ability/ability.factory';

@Injectable()
export default class ProjectsAuthorizationGuard implements CanActivate {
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

    // leggo i dati relativi a tutti i progetti appartenenti all'utente
    // passo i progetti al controllo delle abilità
    // se l'id del progetto corrente è contenuto allora ha accesso

    const { user } = context.switchToHttp().getRequest();
    const projectsQueryResult = await this.databaseService
      .connection('project_admins')
      .where({ admin_id: user.id });

    // admin with his projects
    const admin = new Admin({
      id: user.id,
      projects: projectsQueryResult.map((element) => element.project_id),
    });

    // project from params
    const project = new Project({
      id: parseInt(context.switchToHttp().getRequest().params['id']),
    });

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
