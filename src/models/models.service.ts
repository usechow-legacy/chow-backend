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
    // Connettermi al database del progetto
    // Creare la tabella
    // Salvare nella tabella dei modelli
    // Salvare nella tabella dei campi

    // TODO: devo ricevere l'ìd del progetto
    // const connection = this.database.getTenant();

    // Creates Model Table
    await this.database.connection.schema.createTable(
      createModelDto.physic_name,
      (table) => {
        table.increments('id');
        table.timestamps(false, true);
        createModelDto.fields.forEach((field) => {
          table[field.type](field.physic_name);
        });
      },
    );

    // Inserts the new model in content_model table
    await this.database.connection('content_model').insert({
      logic_name: createModelDto.logic_name,
      physic_name: createModelDto.physic_name,
      description: createModelDto.description,
    });

    const contentModelData = await this.database
      .connection('content_model')
      .select()
      .where({ physic_name: createModelDto.physic_name });
    const contentModel = contentModelData[0];

    // Inserts new fields in model_field table
    createModelDto.fields.forEach(async (field) => {
      await this.database.connection('model_field').insert({
        content_model_fk: contentModel.id,
        logic_name: field.logic_name,
        physic_name: field.physic_name,
        description: field.description,
      });
    });

    const modelFieldsData = await this.database
      .connection('model_field')
      .select()
      .where({ content_model_fk: contentModel.id });

    return {
      id: contentModel.id,
      physic_name: contentModel.physic_name,
      login_name: contentModel.logic_name,
      descrption: contentModel.description,
      fields: modelFieldsData.map((field) => {
        return {
          id: field.id,
          physic_name: field.physic_name,
          login_name: field.logic_name,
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
          .where({ content_model_fk: model.id });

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
      .where({ physic_name: physicName });

    // If content_model with this name doesn't exists
    if (queryResult.length === 0) {
      throw new Error('Model Not Found');
    }
    const model = queryResult[0];

    // Search model_fields by content_model id
    const fieldsResponse = await this.database.connection
      .from('model_field')
      .where({ content_model_fk: model.id });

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
      .where({ physic_name: physicName })
      .del();

    // Rimuovo la tabella dal database
    await this.database.connection.schema.dropTable(physicName);

    return null;
  }
}
