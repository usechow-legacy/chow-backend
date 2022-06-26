import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';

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
  async create(createModelDto: CreateModelDto) {
    const connection = this.database.getTenant(createModelDto.project_id);

    // Creates Model Table
    await connection.schema.createTable(
      createModelDto.physical_name,
      (table) => {
        table.increments('id');
        table.timestamps(false, true);
        createModelDto.fields.forEach((field) => {
          table[field.type](field.physical_name);
        });
      },
    );

    // Inserts the new model in content_model table
    await connection('models').insert({
      logical_name: createModelDto.logical_name,
      physical_name: createModelDto.physical_name,
      description: createModelDto.description,
    });

    const contentModelData = await connection('models')
      .select()
      .where({ physical_name: createModelDto.physical_name });
    const contentModel = contentModelData[0];

    // Inserts new fields in model_field table
    createModelDto.fields.forEach(async (field) => {
      await this.database.connection('model_fields').insert({
        model_id: contentModel.id,
        logical_name: field.logical_name,
        physical_name: field.physical_name,
        description: field.description,
      });
    });

    const modelFieldsData = await connection('model_fields')
      .select()
      .where({ model_id: contentModel.id });

    return {
      id: contentModel.id,
      physical_name: contentModel.physical_name,
      login_name: contentModel.logical_name,
      descrption: contentModel.description,
      fields: modelFieldsData.map((field) => {
        return {
          id: field.id,
          physical_name: field.physical_name,
          login_name: field.logical_name,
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
  async findAll() {
    const models = await this.database.connection.from('content_model');

    const data = await Promise.all(
      models.map(async (model) => {
        const fields = await this.database
          .connection('model_field')
          .where({ model_id: model.id });

        return { ...model, fields };
      }),
    );

    return data;
  }

  /**
   * Find one One table detail by physical name
   *
   * @param physicName Table physical name
   * @returns Table detail
   * @author Mandeep Singh <sonomandeep@gmail.com>
   */
  async findOne(physicName: string) {
    // Search content_model by physic name
    const queryResult = await this.database.connection
      .from('content_model')
      .where({ physical_name: physicName });

    // If content_model with this name doesn't exists
    if (queryResult.length === 0) {
      throw new Error('Model Not Found');
    }
    const model = queryResult[0];

    // Search model_fields by content_model id
    const fieldsResponse = await this.database.connection
      .from('model_field')
      .where({ model_id: model.id });

    const fields = fieldsResponse;
    const data = { ...model, fields };

    return data;
  }

  // TODO: implement update
  update(physicName: string, updateModelDto: UpdateModelDto) {
    return `This action updates a #${physicName} model`;
  }

  /**
   * Removes a model from database
   *
   * @param physicName Table physical name
   * @returns null
   * @author Mandeep Singh <sonomandeep@gmail.com>
   */
  async remove(physicName: string) {
    // Rimuovo il record dalla tabella dei modelli
    await this.database
      .connection('content_model')
      .where({ physical_name: physicName })
      .del();

    // Rimuovo la tabella dal database
    await this.database.connection.schema.dropTable(physicName);

    return null;
  }
}
