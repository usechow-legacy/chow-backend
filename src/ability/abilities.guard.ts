import { ForbiddenError, subject } from '@casl/ability';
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
import { CHECK_ABILITY, RequiredRule } from './abilities.decorator';
import { AbilityFactory } from './ability.factory';

@Injectable()
export class AbilitiesGuard implements CanActivate {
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
    const admin = new Admin();
    admin.id = user.sub;

    const projectsQueryResult = await this.databaseService
      .connection('project_admins')
      .where({ admin_id: admin.id });
    admin.projects = projectsQueryResult.map((element) => element.project_id);

    const ability = this.caslAbilityFactory.defineAbility(admin);

    try {
      rules.forEach((rule) =>
        ForbiddenError.from(ability).throwUnlessCan(rule.action, rule.subject),
      );

      return true;
    } catch (error) {
      if (error instanceof ForbiddenError) {
        throw new ForbiddenException();
      }
    }
  }
}
