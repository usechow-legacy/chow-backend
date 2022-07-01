import {
  ConflictException,
  NotFoundException,
  Injectable,
} from '@nestjs/common';
import { Knex } from 'knex';
import constants from '../constants';
import { fieldTypes, getFieldTypeById } from '../constants/fieldTypes';
import { DatabaseService } from '../database/database.service';
import { CreateFieldDto } from './dto/create-field.dto';
import { UpdateModelDto } from './dto/update-model.dto';
import { FieldType } from './entities/fieldType.entity';
import Model, { ModelType } from './entities/model.entity';
import ModelField, { ModelFieldType } from './entities/modelField.entity';

@Injectable()
export class ModelsService {
  constructor(private database: DatabaseService) {}

  /**
   * Creates a new model.
   *
   * @param model Model to add
   * @returns Created Model schema
   * @author Mandeep Singh <sonomandeep@gmail.com>
   */
  async create(projectId: number, model: ModelType) {
    const connection = this.database.getTenant(projectId);
    const [alreadyExists] = await connection('models')
      .select('*')
      .where({ physical_name: model.physicalName });

    if (!!alreadyExists) {
      throw new ConflictException('Model already exists');
    }

    await _createModelTableAsync(connection, model);
    const insertedModel = await _insertModel(connection, model);
    const insertedFields = await Promise.all(
      model.fields.map(async (field) =>
        _insertField(connection, insertedModel.id, field),
      ),
    );

    return Model.toJson({ ...insertedModel, fields: insertedFields });
  }

  /**
   * Searches all models
   *
   * @returns All models in database
   * @author Mandeep Singh <sonomandeep@gmail.com>
   */
  async findAll(projectId: number) {
    const connection = this.database.getTenant(projectId);

    const models = await connection.from('models');

    const data = await Promise.all(
      models.map(async (model) => {
        const fields = await connection('model_fields').where({
          model_id: model.id,
        });

        return { ...model, fields };
      }),
    );

    return data;
  }

  /**
   * Find one One table detail by physical name
   *
   * @param physicalName Table physical name
   * @returns Table detail
   * @author Mandeep Singh <sonomandeep@gmail.com>
   */
  async findOne(projectId: number, physicalName: string) {
    const connection = this.database.getTenant(projectId);

    // Search content_model by physic name
    const queryResult = await connection
      .from('models')
      .where({ physical_name: physicalName });

    // If content_model with this name doesn't exists
    if (queryResult.length === 0) {
      throw new Error('Model Not Found');
    }
    const model = queryResult[0];

    // Search model_fields by content_model id
    const fieldsResponse = await connection
      .from('model_fields')
      .where({ model_id: model.id });

    const fields = fieldsResponse;
    const data = { ...model, fields };

    return data;
  }

  // TODO: implement update
  async update(
    projectId: number,
    physicalName: string,
    updateModelDto: UpdateModelDto,
  ) {
    // const connection = this.database.getTenant(projectId);
    // const updatedModel = await connection(physicalName)
    //   .where({ physical_name: physicalName })
    //   .update(updateModelDto)
    //   .returning('*');
    // return updatedModel;
    throw new Error('Not implemented');
  }

  async craeteField(
    projectId: number,
    physicalName: string,
    createFieldDto: CreateFieldDto,
  ) {
    const connection = this.database.getTenant(projectId);

    const [model] = await connection
      .from('models')
      .where({ physical_name: physicalName });

    if (!model) {
      throw new NotFoundException('Model not found');
    }

    const [foundField] = await connection(
      constants.database.tables.tenant.model_fields,
    ).where({ physical_name: createFieldDto.physical_name });

    if (foundField) {
      throw new ConflictException('Field already exists');
    }

    const [insertedField] = await connection(
      constants.database.tables.tenant.model_fields,
    )
      .insert({
        model_id: model.id,
        logical_name: createFieldDto.logical_name,
        physical_name: createFieldDto.physical_name,
        type_id: createFieldDto.type_id,
      })
      .returning('*');

    return insertedField;
  }

  /**
   * Removes a model from database
   *
   * @param physicalName Table physical name
   * @returns null
   * @author Mandeep Singh <sonomandeep@gmail.com>
   */
  async remove(projectId: number, physicalName: string) {
    const connection = this.database.getTenant(projectId);

    const [project] = await connection
      .from('models')
      .where({ physical_name: physicalName });

    if (!project) {
      throw new NotFoundException('Model not found');
    }

    await connection('models').where({ physical_name: physicalName }).del();
    await connection.schema.dropTable(physicalName);

    return null;
  }

  findFieldTypes(): FieldType[] {
    return fieldTypes;
  }
}

const _createModelTableAsync = (connection: Knex, model: ModelType) => {
  return connection.schema.createTable(model.physicalName, (table) => {
    table.increments('id');
    table.timestamps(false, true);
    model.fields.forEach((field) => {
      table[getFieldTypeById(field.typeId).physicalName](field.physicalName);
    });
  });
};

const _insertModel: (
  connection: Knex,
  model: ModelType,
) => Promise<Model> = async (connection, model) => {
  const [inserted] = await connection('models')
    .insert({
      logical_name: model.logicalName,
      physical_name: model.physicalName,
      description: model.description,
    })
    .returning('*');

  if (!inserted) {
    throw new Error('Error inserting model');
  }

  return Model.fromJson({
    id: inserted.id,
    logicalName: inserted.logical_name,
    physicalName: inserted.physical_name,
    description: inserted.description,
    createdAt: inserted.created_at,
    updatedAt: inserted.updated_at,
  });
};

const _insertField: (
  connection: Knex,
  modelId: number,
  field: ModelFieldType,
) => Promise<ModelField> = async (connection, modelId, field) => {
  const [inserted] = await connection(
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

  return ModelField.fromJson({
    id: inserted.id,
    logicalName: inserted.logical_name,
    physicalName: inserted.physical_name,
    typeId: inserted.type_id,
    modelId: inserted.model_id,
    createdAt: inserted.created_at,
    updatedAt: inserted.updated_at,
  });
};
