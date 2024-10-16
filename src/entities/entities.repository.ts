import { Inject, Injectable, Scope } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { EntityTypes } from 'src/common/types';
import { DatabaseService } from 'src/database/database.service';
import { Project } from 'src/projects/entities';
import { CreateEntityDto } from './dto/create-entity.dto';
import { UpdateEntityDto } from './dto/update-entity.dto';

@Injectable({ scope: Scope.REQUEST })
export class EntitiesRepository {
  constructor(
    @Inject(REQUEST)
    private request: Request & { project: Project; params: { entity_type: EntityTypes } },
    private readonly database: DatabaseService,
  ) {}

  async getSection(id: number) {
    const [section] = await this.database.connection
      .withSchema(this.request.project.physical_name)
      .from('sections')
      .where({ id, entity_type: this.request.params.entity_type });

    return section;
  }

  async readEntityByPhysicalName(name: string) {
    const [entity] = await this.database.connection
      .withSchema(this.request.project.physical_name)
      .from('entities')
      .where({ physical_name: name, entity_type: this.request.params.entity_type });

    return entity;
  }

  async readEntityById(id: number) {
    const [entity] = await this.database.connection
      .withSchema(this.request.project.physical_name)
      .from('entities')
      .where({
        id,
      });

    return entity;
  }

  async readEntities() {
    return await this.database.connection
      .withSchema(this.request.project.physical_name)
      .from('entities')
      .where({ entity_type: this.request.params.entity_type });
  }

  async createTable(input: CreateEntityDto) {
    const transaction = await this.database.connection.transaction();

    await transaction.schema
      .withSchema(this.request.project.physical_name)
      .createTable(this.getTableName(input.physical_name, this.request.params.entity_type), (table) => {
        table.increments('id');
        table.timestamps(false, true);
      });
    const [entity] = await transaction
      .withSchema(this.request.project.physical_name)
      .table('entities')
      .insert({
        logical_name: input.logical_name,
        physical_name: input.physical_name,
        description: input.description,
        section: input.section,
        entity_type: this.request.params.entity_type,
      })
      .returning('*');
    await transaction.commit();

    return entity;
  }

  async updateEntity(name: string, input: UpdateEntityDto) {
    const [entity] = await this.database.connection
      .withSchema(this.request.project.physical_name)
      .table('entities')
      .update(input)
      .where({ physical_name: name, entity_type: this.request.params.entity_type })
      .returning('*');

    return entity;
  }

  async removeEntityByName(name: string) {
    const [entity] = await this.database.connection
      .withSchema(this.request.project.physical_name)
      .table('entities')
      .del()
      .where({ physical_name: name, entity_type: this.request.params.entity_type })
      .returning('*');

    return entity;
  }

  getTableName(project: string, entityType: string) {
    if (entityType === 'models') {
      return `m_${project}`;
    }

    return `p_${project}`;
  }
}
