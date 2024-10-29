import { Inject, Injectable, Scope } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { RequestWithProjectAndEntityType } from 'src/common/types';
import { DatabaseService } from 'src/database/database.service';
import { getTableName } from 'src/entities/entities/entity.entity';

@Injectable({ scope: Scope.REQUEST })
export class ContentRepository {
  constructor(
    @Inject(REQUEST)
    private request: RequestWithProjectAndEntityType,
    private readonly database: DatabaseService,
  ) {}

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
}
