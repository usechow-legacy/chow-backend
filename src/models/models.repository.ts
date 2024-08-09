import { Model, ModelFieldJsonType, ModelJsonType, ModelType } from './entities';
import constants from 'src/constants';
import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { Section } from 'src/sections/entities';

@Injectable()
export class ModelsRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async findAll(project: string): Promise<Model[]> {
    return await this.databaseService.connection
      .withSchema(project)
      .select('id', 'logical_name', 'physical_name', 'description', 'section_id')
      .from(constants.database.tables.tenant.models);
  }

  async findModel(project: string, model: string): Promise<Model | null> {
    const [model_] = await this.databaseService.connection
      .withSchema(project)
      .from(constants.database.tables.tenant.models)
      .select('*')
      .where({ physical_name: model });
    return model_ ? Model.fromJson(model_) : null;
  }

  async findFields(project: string, model_id: number): Promise<ModelFieldJsonType[]> {
    const fields = await this.databaseService.connection
      .withSchema(project)
      .select('*')
      .from(constants.database.tables.tenant.model_fields)
      .where({ model_id });
    return fields;
  }

  async findSection(project: string, section_id: number): Promise<Section | null> {
    const [section] = await this.databaseService.connection
      .withSchema(project)
      .select('*')
      .from(constants.database.tables.tenant.sections)
      .where({ id: section_id });
    return section;
  }

  async insertModel(project: string, model: ModelType): Promise<Model> {
    let inserted: ModelJsonType;
    await this.databaseService.connection.transaction(async (trx) => {
      try {
        await trx.schema.withSchema(project).createTable(`m_${model.physicalName}`, (table) => {
          table.increments('id');
          table.timestamps(false, true);
        });
      } catch (error) {
        // eslint-disable-next-line quotes
        throw new Error("Error creating model's table");
      }

      [inserted] = await trx
        .withSchema(project)
        .from(constants.database.tables.tenant.models)
        .insert({
          logical_name: model.logicalName,
          physical_name: model.physicalName,
          description: model.description,
          section_id: model.sectionId,
        })
        .returning(['id', 'logical_name', 'physical_name', 'description', 'section_id']);

      if (!inserted) {
        throw new Error('Error inserting model');
      }
    });
    return Model.fromJson(inserted);
  }

  async updateModel(project: string, model: string, modelChanges: object): Promise<ModelJsonType> {
    let modelUpdated;
    await this.databaseService.connection.transaction(async (trx) => {
      if (modelChanges['physical_name']) {
        await trx.schema.withSchema(project).renameTable(`m_${model}`, `m_${modelChanges['physical_name']}`);
      }

      [modelUpdated] = await trx
        .withSchema(project)
        .from(constants.database.tables.tenant.models)
        .where({ physical_name: model })
        .update({ ...modelChanges })
        .returning(['id', 'logical_name', 'physical_name', 'description', 'section_id']);
    });
    return modelUpdated;
  }

  async findModelWithRelation(project: string, model: string): Promise<ModelJsonType & { has_rel: number }> {
    const [model_] = await this.databaseService.connection
      .withSchema(project)
      .from(constants.database.tables.tenant.models)
      .select('models.*', 'relation_definitions.id AS has_rel')
      .leftJoin(constants.database.tables.tenant.relation_definitions, 'models.id', 'relation_definitions.model')
      .where({ physical_name: model });
    return model_;
  }

  async removeModel(project: string, model: ModelJsonType): Promise<ModelJsonType> {
    let deletedModel;

    await this.databaseService.connection.transaction(async (trx) => {
      await trx.schema.withSchema(project).dropTable(`m_${model.physical_name}`);

      const deletedModelFields = await trx
        .withSchema(project)
        .from(constants.database.tables.tenant.model_fields)
        .del()
        .where({ model_id: model.id })
        .returning('*');

      const deletedModelFieldsIds = deletedModelFields.map((obj) => obj.id);

      await this.databaseService.connection
        .withSchema(project)
        .from(constants.database.tables.tenant.relation_definitions)
        .del()
        .where({
          relation_for: 'model',
        })
        .whereIn('field_id', deletedModelFieldsIds)
        .returning('*');

      [deletedModel] = await trx
        .withSchema(project)
        .from(constants.database.tables.tenant.models)
        .del()
        .where({ id: model.id })
        .returning(['id', 'logical_name', 'physical_name', 'description', 'section_id']);
    });

    return deletedModel;
  }
}
