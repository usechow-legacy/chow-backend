import {
  ConflictException,
  NotFoundException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { fieldTypes, getFieldTypeById } from '../constants/fieldTypes';
import { DatabaseService } from '../database/database.service';
import { UpdateModelDto } from './dto/update-model.dto';
import { FieldType } from './entities/fieldType.entity';
import Model, { ModelType } from './entities/model.entity';
import ModelField from './entities/modelField.entity';
import {
  checkIfModelExists,
  createModelTable,
  insertModel,
  insertField,
} from './models.utils';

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

    const exists = await checkIfModelExists(connection, model.physicalName);
    if (exists) {
      throw new ConflictException('Model already exists');
    }

    try {
      await createModelTable(connection, model);
      const insertedModel = await insertModel(connection, model);
      const insertedFields = await Promise.all(
        model.fields.map(async (field) =>
          insertField(connection, insertedModel.id, field),
        ),
      );

      return Model.toJson({ ...insertedModel, fields: insertedFields });
    } catch (error) {
      throw new InternalServerErrorException(error);
    }
  }

  /**
   * Searches all models
   *
   * @returns All models in database
   * @author Mandeep Singh <sonomandeep@gmail.com>
   */
  async findAll(projectId: number) {
    const connection = this.database.getTenant(projectId);
    const foundModels = await connection.from('models');

    const models = await Promise.all(
      foundModels.map(async (model) => {
        const fields = await connection.from('model_fields').where({
          model_id: model.id,
        });

        return Model.fromJson({ ...model, fields });
      }),
    );

    return models.map((model) => Model.toJson(model));
  }

  /**
   * Find one model by physical name
   *
   * @param physicalName Table physical name
   * @returns Table detail
   * @author Mandeep Singh <sonomandeep@gmail.com>
   */
  async findOne(projectId: number, physicalName: string) {
    const connection = this.database.getTenant(projectId);

    // Search model by physic name
    const [model] = await connection
      .from('models')
      .where({ physical_name: physicalName });
    if (!model) {
      throw new NotFoundException('Model Not Found');
    }

    const fields = await connection
      .from('model_fields')
      .where({ model_id: model.id });

    const data = Model.fromJson({ ...model, fields });
    return Model.toJson(data);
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

  /**
   * Removes a model from database
   *
   * @param physicalName Table physical name
   * @returns null
   * @author Mandeep Singh <sonomandeep@gmail.com>
   */
  async remove(projectId: number, physicalName: string) {
    const connection = this.database.getTenant(projectId);

    const [model] = await connection
      .from('models')
      .where({ physical_name: physicalName });

    if (!model) {
      throw new NotFoundException('Model not found');
    }

    await connection('models').where({ physical_name: physicalName }).del();
    await connection.schema.dropTable(physicalName);

    const data = Model.fromJson(model);
    return Model.toJson(data);
  }

  /**
   * Adds a new field to a model
   *
   * @param projectId Project id
   * @param physicalName Model physical name
   * @param field Field to add
   * @returns Added field
   */
  async craeteField(
    projectId: number,
    physicalName: string,
    field: ModelField,
  ) {
    const connection = this.database.getTenant(projectId);

    const [model] = await connection
      .from('models')
      .where({ physical_name: physicalName });

    if (!model) {
      throw new NotFoundException('Model not found');
    }

    const [foundField] = await connection('model_fields').where({
      physical_name: field.physicalName,
      model_id: model.id,
    });

    if (foundField) {
      throw new ConflictException('Field already exists');
    }
    const fieldType = getFieldTypeById(field.typeId);

    const insertedField = await insertField(connection, model.id, {
      ...field,
      typeId: fieldType.id,
    });
    console.log({ insertedField });

    return ModelField.toJson(insertedField);
  }

  findFieldTypes(): FieldType[] {
    return fieldTypes;
  }
}
