import {
  ConflictException,
  NotFoundException,
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import constants from 'src/constants';
import { DatabaseService } from '../database/database.service';
import { CreateFieldDto } from './dto/create-field.dto';
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';
import { FieldType } from './entities/fieldType.entity';

const fieldTypes: FieldType[] = [
  {
    id: 0,
    physicalName: 'string',
    logicalName: 'Testo',
  },
  {
    id: 1,
    physicalName: 'integer',
    logicalName: 'Numero',
  },
];

const getFieldTypeById = (id: number): FieldType => {
  const fieldType = fieldTypes.find((fieldType) => fieldType.id === id);
  if (!fieldType) {
    throw new BadRequestException(`Field type with id ${id} not found`);
  }

  return fieldType;
};

@Injectable()
export class ModelsService {
  constructor(private database: DatabaseService) {}

  /**
   * Creates a new model
   *
   * @param createModelDto DTO
   * @returns Created Model schema
   * @author Mandeep Singh <sonomandeep@gmail.com>
   */
  async create(projectId: number, createModelDto: CreateModelDto) {
    const connection = this.database.getTenant(projectId);

    // Check if model already exists
    const [alreadyExists] = await connection('models')
      .select('*')
      .where({ physical_name: createModelDto.physical_name });

    if (!!alreadyExists) {
      throw new ConflictException('Model already exists');
    }

    // Creates Model Table
    await connection.schema.createTable(
      createModelDto.physical_name,
      (table) => {
        table.increments('id');
        table.timestamps(false, true);
        createModelDto.fields.forEach((field) => {
          // Creates model table columns
          table[getFieldTypeById(field.type).physicalName](field.physical_name);
        });
      },
    );

    // Inserts the new model in content_model table
    const [insertedModel] = await connection('models')
      .insert({
        logical_name: createModelDto.logical_name,
        physical_name: createModelDto.physical_name,
        description: createModelDto.description,
      })
      .returning('*');

    // Inserts new fields in model_fields table
    const insertedFields = await Promise.all(
      createModelDto.fields.map(async (field) => {
        const [insertedField] = await connection(
          constants.database.tables.tenant.model_fields,
        )
          .insert({
            model_id: insertedModel.id,
            logical_name: field.logical_name,
            physical_name: field.physical_name,
            type: field.type,
          })
          .returning('*');

        return insertedField;
      }),
    );

    return {
      id: insertedModel.id,
      physical_name: insertedModel.physical_name,
      logical_name: insertedModel.logical_name,
      descrption: insertedModel.description,
      fields: insertedFields.map((field) => {
        return {
          id: field.id,
          physical_name: field.physical_name,
          logical_name: field.logical_name,
          descrption: field.description,
        };
      }),
    };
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
        type: createFieldDto.type,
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
