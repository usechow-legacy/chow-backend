import { Injectable } from '@nestjs/common';
import {
  InferSubjects,
  Ability,
  AbilityBuilder,
  AbilityClass,
  ExtractSubjectType,
} from '@casl/ability';
import { Admin } from '../admins/entities/admin.entity';
import { Project } from '../projects/entities/project.entity';
import Model from 'src/models/entities/model.entity';

export enum Action {
  Manage = 'manage',
  Create = 'create',
  ReadOne = 'read_one',
  ReadAll = 'read_all',
  Update = 'update',
  Delete = 'delete',
}

export type Subjects = InferSubjects<
  typeof Admin | typeof Project | typeof Model | 'all'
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

    // MODELS
    // Devo ottenere l'id del progetto di cui fa parte il modello, se l'admin fa parte del progetto
    // con quell'id allora può eseguire le azioni sul modello
    can(Action.Create, Model); // Solo se l'admin fa parte del progetto
    can(Action.ReadOne, Model); // Solo se l'admin fa parte del progetto
    can(Action.ReadAll, Model); // Solo se l'admin fa parte del progetto
    can(Action.Update, Model); // Solo se l'admin fa parte del progetto
    can(Action.Delete, Model); // Solo se l'admin fa parte del progetto

    return build({
      detectSubjectType: (item) =>
        item.constructor as ExtractSubjectType<Subjects>,
    });
  }
}
