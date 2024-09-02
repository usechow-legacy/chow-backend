import { ConflictException } from '@nestjs/common';
import { Knex } from 'knex';
import constants from 'src/constants';
import { getFieldTypeById } from 'src/constants/fieldTypes';
import { Model, ModelType, ModelJsonType, ModelField, ModelFieldType, ModelFieldJsonType } from './entities';
import { PinoLogger } from 'nestjs-pino';

export const checkIfModelExists: (
  connection: Knex.QueryBuilder,
  modelPhysicalName: string,
) => Promise<boolean> = async (connection, modelPhysicalName) => {
  const [alreadyExists] = await connection
    .from(constants.database.tables.tenant.models)
    .select('*')
    .where({ physical_name: modelPhysicalName });

  return alreadyExists ? true : false;
};

export const createModelTable = async (connection: Knex, project: string, model: ModelType) => {
  try {
    await connection.schema.withSchema(project).createTable(`m_${model.physicalName}`, (table) => {
      table.increments('id');
      table.timestamps(false, true);
    });
  } catch (error) {
    // eslint-disable-next-line quotes
    throw new Error("Error creating model's table");
  }
};

export const insertModel: (
  logger: PinoLogger,
  connection: Knex.QueryBuilder,
  model: ModelType,
) => Promise<Model> = async (logger, connection, model) => {
  try {
    const [inserted]: ModelJsonType[] = await connection
      .from(constants.database.tables.tenant.models)
      .insert({
        logical_name: model.logicalName,
        physical_name: model.physicalName,
        description: model.description,
        section_id: model.sectionId !== 0 ? model.sectionId : null,
      })
      .returning(['id', 'logical_name', 'physical_name', 'description', 'section_id']);

    if (!inserted) {
      throw new Error('Error inserting model');
    }
    return Model.fromJson(inserted);
  } catch (error) {
    logger.error('Error inserting model', { error });
    throw new Error('Error inserting model');
  }
};

export const insertField: (connection: Knex, model: Model, field: ModelFieldType) => Promise<ModelFieldType> = async (
  connection,
  model,
  field,
) => {
  // Check if field already exists
  const [foundField] = await connection(constants.database.tables.tenant.model_fields).where({
    physical_name: field.physicalName,
    model_id: model.id,
  });
  if (foundField) {
    throw new ConflictException('Field already exists');
  }

  try {
    // Adds field to model table
    await connection.schema.alterTable(model.physicalName, (table) => {
      table[getFieldTypeById(field.typeId).physicalName](field.physicalName).nullable(!field.required);
    });

    // Adds field to model_fields table
    const [inserted]: ModelFieldJsonType[] = await connection(constants.database.tables.tenant.model_fields)
      .insert({
        model_id: model.id,
        logical_name: field.logicalName,
        physical_name: field.physicalName,
        type_id: field.typeId,
        required: field.required,
      })
      .returning('*');

    return ModelField.fromJson(inserted);
  } catch (error) {
    console.log({ error });
    throw new Error('Error inserting field');
  }
};

export const removeFieldsRelations: (
  connection: Knex,
  project: string,
  fields: Array<string>,
) => Promise<object> = async (connection, project, fields) => {
  const deletedRows = await connection
    .withSchema(project)
    .from(constants.database.tables.tenant.relations)
    .del()
    .whereIn('field', fields)
    .returning('*');

  if (deletedRows && deletedRows.length > 0) {
    deletedRows.map(async (relation) =>
      connection.raw(`DROP TABLE IF EXISTS ${project}.${relation.related_table} CASCADE;`),
    );
  }

  return deletedRows;
};
