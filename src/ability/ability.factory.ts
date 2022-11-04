import { Injectable } from '@nestjs/common';
import {
  InferSubjects,
  Ability,
  AbilityBuilder,
  AbilityClass,
  ExtractSubjectType,
} from '@casl/ability';
import { Admin } from '../admins/entities';
import { Project } from '../projects/entities/project.entity';
import { Media } from 'src/media/entities';
import { Model } from 'src/models/entities';

export enum Action {
  Manage = 'manage',
  Create = 'create',
  ReadOne = 'read_one',
  ReadAll = 'read_all',
  Update = 'update',
  Delete = 'delete',
}

export type Subjects = InferSubjects<
  typeof Admin | typeof Project | typeof Media | 'all'
>;
export type AppAbility = Ability<[Action, Subjects]>;

type AbilityFactoryParams = {
  admin: Admin;
};

@Injectable()
export class AbilityFactory {
  defineAbility({ admin }: AbilityFactoryParams) {
    const { can, build } = new AbilityBuilder(
      Ability as AbilityClass<AppAbility>,
    );

    // ADMINS
    can(Action.Manage, Admin, { id: { $eq: admin.id } });

    // PROJECTS
    can(Action.Create, Project);
    can(Action.ReadOne, Project, { id: { $in: admin.projects } });
    can(Action.Update, Project, { id: { $in: admin.projects } });
    can(Action.Delete, Project, { id: { $in: admin.projects } });

    // MEDIA
    can(Action.Create, Media, { project: { $in: admin.projects } });
    can(Action.ReadOne, Media, { project: { $in: admin.projects } });
    can(Action.Update, Media, { project: { $in: admin.projects } });
    can(Action.Delete, Media, { project: { $in: admin.projects } });

    return build({
      detectSubjectType: (item) =>
        item.constructor as ExtractSubjectType<Subjects>,
    });
  }
}
