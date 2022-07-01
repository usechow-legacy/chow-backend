import constants from '../constants';
import { Knex } from 'knex';
import { getFieldTypeById } from 'src/constants/fieldTypes';
import Model, { ModelType, ModelJsonType } from './entities/model.entity';
import ModelField, {
  ModelFieldType,
  ModelFieldJsonType,
} from './entities/modelField.entity';

export const checkIfModelExists: (
  connection: Knex,
  modelPhysicalName: string,
) => Promise<boolean> = async (connection, modelPhysicalName) => {
  const [alreadyExists] = await connection('models')
    .select('*')
    .where({ physical_name: modelPhysicalName });

  return alreadyExists;
};

export const createModelTable = async (connection: Knex, model: ModelType) => {
  try {
    await connection.schema.createTable(model.physicalName, (table) => {
      table.increments('id');
      table.timestamps(false, true);
      model.fields.forEach((field) => {
        table[getFieldTypeById(field.typeId).physicalName](field.physicalName);
      });
    });
  } catch (error) {
    throw new Error("Error creating model's table");
  }
};

export const insertModel: (
  connection: Knex,
  model: ModelType,
) => Promise<Model> = async (connection, model) => {
  const [inserted]: ModelJsonType[] = await connection('models')
    .insert({
      logical_name: model.logicalName,
      physical_name: model.physicalName,
      description: model.description,
    })
    .returning('*');

  if (!inserted) {
    throw new Error('Error inserting model');
  }

  return Model.fromJson(inserted);
};

export const insertField: (
  connection: Knex,
  modelId: number,
  field: ModelFieldType,
) => Promise<ModelField> = async (connection, modelId, field) => {
  const [inserted]: ModelFieldJsonType[] = await connection(
    constants.database.tables.tenant.model_fields,
  )
    .insert({
      model_id: modelId,
      logical_name: field.logicalName,
      physical_name: field.physicalName,
      type_id: field.typeId,
    })
    .returning('*');

  if (!inserted) {
    throw new Error('Error inserting field');
  }

  return ModelField.fromJson(inserted);
};
