import { BadRequestException, Inject, Injectable, NotFoundException, Scope } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { RequestWithProjectAndEntityType } from 'src/common/types';
import { DatabaseService } from 'src/database/database.service';
import { Entity, getTableName } from 'src/entities/entities/entity.entity';
import { CreateFieldDto } from './dto/create-field.dto';
import { Knex } from 'knex';
import { FieldTypeEnum } from 'src/constants/fieldTypes';
import { Field, FieldEntity } from './entities/field.entity';
import { UpdateFieldDto } from './dto/update-field.dto';
import RelationEnum from 'src/lib/types/relation.enum';
import { EntitiesRepository } from 'src/entities/entities.repository';

@Injectable({ scope: Scope.REQUEST })
export class FieldsRepository {
  constructor(
    @Inject(REQUEST)
    private request: RequestWithProjectAndEntityType,
    private readonly database: DatabaseService,
    private readonly entities: EntitiesRepository,
  ) {}

  async readFields(entity: Entity): Promise<Array<Field>> {
    const fields = await this.database.connection
      .withSchema(this.request.project.physical_name)
      .from('fields')
      .where({ entity: entity.id });

    return fields.map((field) => FieldEntity.fromRaw(field));
  }

  async readFieldByName(entity: Entity, name: string): Promise<Field | null> {
    const [field] = await this.database.connection
      .withSchema(this.request.project.physical_name)
      .from('fields')
      .where({ physical_name: name, entity: entity.id });

    return field ? FieldEntity.fromRaw(field) : null;
  }

  async readFieldById(id: number): Promise<Field> {
    const [field] = await this.database.connection.withSchema(this.request.project.physical_name).from('fields').where({
      id,
    });
    if (!field) {
      throw new NotFoundException({ message: 'Field not found.' });
    }

    return FieldEntity.fromRaw(field);
  }

  async createField(entity: Entity, input: CreateFieldDto): Promise<Field> {
    const transaction = await this.database.connection.transaction();
    const field = await this.saveColumnMetadata(transaction, entity, input);

    if (input.type === FieldTypeEnum.RELATION) {
      const relationTableName = `r_${entity.physicalName}_${field.physicalName}`;
      const targetEntity = await this.entities.readEntityById(input.target);
      const displayField = await this.readFieldById(input.display_field);

      await this.createRelationDefinition(transaction, {
        type: input.relation_type as RelationEnum,
        field: field.id,
        relationTable: relationTableName,
        displayField: displayField.id,
        source: entity.id,
        target: targetEntity.id,
      });
      await this.createRelationTable(transaction, relationTableName, entity, targetEntity);
    } else {
      await this.createColumn(transaction, entity, input);
    }
    await transaction.commit();

    return field;
  }

  async updateField(entity: Entity, name: string, input: UpdateFieldDto): Promise<Field | null> {
    const [field] = await this.database.connection
      .withSchema(this.request.project.physical_name)
      .table('fields')
      .update(input)
      .where({ physical_name: name, entity: entity.id })
      .returning('*');

    return field ? FieldEntity.fromRaw(field) : null;
  }

  async removeField(entity: Entity, name: string): Promise<Field> {
    const transaction = await this.database.connection.transaction();
    const field = await this.removeFieldMetadata(transaction, entity.id, name);
    await this.removeColumnFromTable(transaction, entity, name);
    await transaction.commit();

    return field;
  }

  private async saveColumnMetadata(
    transaction: Knex.Transaction,
    entity: Entity,
    meta: CreateFieldDto,
  ): Promise<Field> {
    const [field] = await transaction
      .withSchema(this.request.project.physical_name)
      .table('fields')
      .insert({
        logical_name: meta.logical_name,
        physical_name: meta.physical_name,
        description: meta.description,
        type: meta.type,
        entity: entity.id,
        placeholder: meta.placeholder,
        required: meta.required,
        multiple_values: meta.multiple_values,
        source_field: meta.source_field,
      })
      .returning('*');

    return FieldEntity.fromRaw(field);
  }

  private async createColumn(transaction: Knex.Transaction, entity: Entity, meta: CreateFieldDto): Promise<void> {
    await transaction.schema
      .withSchema(this.request.project.physical_name)
      .alterTable(getTableName(entity.physicalName, entity.entityType), (table) => {
        this.getColumnBuilder(meta, table);
      });
  }

  private async createRelationDefinition(
    transaction: Knex.Transaction,
    input: {
      type: RelationEnum;
      field: number;
      relationTable: string;
      displayField: number;
      source: number;
      target: number;
    },
  ) {
    await transaction.withSchema(this.request.project.physical_name).table('relations').insert(
      {
        type: input.type,
        field: input.field,
        relation_table: input.relationTable,
        display_field: input.displayField,
        source: input.source,
        target: input.target,
      },
      '*',
    );
  }

  private createRelationTable(transaction: Knex.Transaction, tableName: string, source: Entity, target: Entity) {
    return transaction.schema.withSchema(this.request.project.physical_name).createTable(tableName, (table) => {
      table.increments('id').primary();
      table.integer(source.physicalName).unsigned().notNullable();
      table
        .foreign(source.physicalName)
        .references('id')
        .inTable(`${this.request.project.physical_name}.m_${source.physicalName}`)
        .onDelete('CASCADE');
      table.integer(target.physicalName).unsigned().notNullable();
      table
        .foreign(target.physicalName)
        .references('id')
        .inTable(`${this.request.project.physical_name}.m_${target.physicalName}`)
        .onDelete('CASCADE');
      table.timestamps(false, true);
    });
  }

  private getColumnBuilder(meta: CreateFieldDto, table: Knex.CreateTableBuilder): Knex.ColumnBuilder {
    switch (meta.type) {
      case FieldTypeEnum.TEXT:
      case FieldTypeEnum.HIDDEN_TEXT: {
        return table.text(meta.physical_name);
      }

      case FieldTypeEnum.FORMATTED_TEXT: {
        return table.jsonb(meta.physical_name);
      }

      case FieldTypeEnum.EMAIL: {
        return table.string(meta.physical_name, 255);
      }

      case FieldTypeEnum.NUMBER: {
        return table.integer(meta.physical_name).defaultTo(0);
      }

      case FieldTypeEnum.DATE: {
        return table.date(meta.physical_name);
      }

      case FieldTypeEnum.MEDIA: {
        return table.specificType(meta.physical_name, 'INTEGER[]');
      }

      case FieldTypeEnum.RELATION: {
        return;
      }

      case FieldTypeEnum.DECIMAL_NUMBER: {
        return table.decimal(meta.physical_name, 128, 64);
      }

      case FieldTypeEnum.BOOLEAN: {
        return table.boolean(meta.physical_name);
      }

      case FieldTypeEnum.UUID: {
        return table.text(meta.physical_name);
      }

      default: {
        throw new BadRequestException({ message: `Field type not allowed: ${meta.type}`, input: meta });
      }
    }
  }

  private async removeFieldMetadata(transaction: Knex.Transaction, entity: number, name: string): Promise<Field> {
    const [field] = await transaction
      .withSchema(this.request.project.physical_name)
      .from('fields')
      .where({ physical_name: name, entity })
      .del('*');

    if (!field) {
      throw new NotFoundException({ message: 'Field not found' });
    }

    return field;
  }

  private async removeColumnFromTable(transaction: Knex.Transaction, entity: Entity, name: string): Promise<void> {
    await transaction.schema
      .withSchema(this.request.project.physical_name)
      .alterTable(getTableName(entity.physicalName, entity.entityType), (table) => {
        table.dropColumn(name);
      });
  }
}
