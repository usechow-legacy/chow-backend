import { Inject, Injectable, NotFoundException, Scope } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { RequestWithProjectAndEntityType } from 'src/common/types';
import { DatabaseService } from 'src/database/database.service';
import { Entity, getTableName } from 'src/entities/entities/entity.entity';

@Injectable({ scope: Scope.REQUEST })
export class ContentRepository {
  constructor(
    @Inject(REQUEST)
    private request: RequestWithProjectAndEntityType,
    private readonly database: DatabaseService,
  ) {}

  async readOne(entity: Entity, id: number) {
    const [item] = await this.database.connection
      .withSchema(this.request.project.physical_name)
      .from(getTableName(entity.physicalName, this.request.params.entity_type))
      .select('*')
      .where({ id });

    if (!item) {
      throw new NotFoundException({
        message: 'Item not found.',
        input: { project: this.request.project, entityType: this.request.params.entity_type, entity, id },
      });
    }

    return item;
  }

  async readAll(entity: Entity) {
    const items = await this.database.connection
      .withSchema(this.request.project.physical_name)
      .from(getTableName(entity.physicalName, this.request.params.entity_type))
      .select('*');
    // TODO: pagination & sorting
    // TODO: Handle media & relations

    return items;
  }

  async createContent(entity: string, input: Record<string, unknown>) {
    const transaction = await this.database.connection.transaction();

    const [item] = await transaction
      .withSchema(this.request.project.physical_name)
      .into(getTableName(entity, this.request.params.entity_type))
      .insert(input)
      .returning('*');

    // TODO: Handle relations

    await transaction.commit();
    return item;
  }

  async updateContent(entity: Entity, id: number, fields: Record<string, unknown>) {
    const transaction = await this.database.connection.transaction();

    const hasFields = Object.keys(fields).length > 0;

    const [item] = hasFields
      ? await transaction
          .withSchema(this.request.project.physical_name)
          .table(getTableName(entity.physicalName, this.request.params.entity_type))
          .update(fields)
          .where({ id })
          .returning('*')
      : await transaction
          .withSchema(this.request.project.physical_name)
          .table(getTableName(entity.physicalName, this.request.params.entity_type))
          .where({ id });

    if (!item) {
      throw new NotFoundException({
        message: 'Item not found.',
        input: { project: this.request.project, entityType: this.request.params.entity_type, entity, id },
      });
    }
    // TODO: Handle relations update

    await transaction.commit();
    return item;
  }

  async remove(entity: Entity, id: number) {
    const [item] = await this.database.connection
      .withSchema(this.request.project.physical_name)
      .from(getTableName(entity.physicalName, this.request.params.entity_type))
      .del()
      .where({ id })
      .returning('*');

    if (!item) {
      throw new NotFoundException({
        message: 'Item not found.',
        input: { project: this.request.project, entityType: this.request.params.entity_type, entity, id },
      });
    }

    return item;
  }
}
