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

type AbilityFactoryParams = {
  admin: Admin;
};

@Injectable()
export class AbilityFactory {
  defineAbility({ admin }: AbilityFactoryParams) {
    console.log({ admin });
    const { can, build } = new AbilityBuilder(
      Ability as AbilityClass<AppAbility>,
    );

    // ADMINS
    can(Action.Manage, Admin, { id: { $eq: admin.id } });

    // PROJECTS
    // can(Action.Create, Project);
    // can(Action.Delete, Project, { id: { $in: admin.projects } });

    return build({
      detectSubjectType: (item) =>
        item.constructor as ExtractSubjectType<Subjects>,
    });
  }
}
