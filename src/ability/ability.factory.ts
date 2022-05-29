import { Injectable } from '@nestjs/common';
import {
  InferSubjects,
  Ability,
  AbilityBuilder,
  AbilityClass,
  ExtractSubjectType,
} from '@casl/ability';
import { Admin } from '../admin/entities/admin.entity';
import { Project } from 'src/projects/entities/project.entity';

export enum Action {
  Manage = 'manage',
  Create = 'create',
  Read = 'read',
  Update = 'update',
  Delete = 'delete',
}

export type Subjects = InferSubjects<typeof Admin | typeof Project | 'all'>;
export type AppAbility = Ability<[Action, Subjects]>;

@Injectable()
export class AbilityFactory {
  defineAbility(admin: Admin) {
    console.log({ admin });

    const { can, build } = new AbilityBuilder(
      Ability as AbilityClass<AppAbility>,
    );

    can(Action.Read, Admin);
    can(Action.Create, Project);

    return build({
      detectSubjectType: (item) =>
        item.constructor as ExtractSubjectType<Subjects>,
    });
  }
}
