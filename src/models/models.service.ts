import { ConflictException, Injectable } from '@nestjs/common';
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
    // FATTO - Leggere la connessione al database del progetto
    // Controllare se il modello già esiste
    // Creare la nuova tabella
    // Salvare il modello nella tabella dei modelli
    // Salvare i campi del modello nella tabella dei campi

    // TODO: Controllare l'utente possiede questo progetto
    const connection = this.database.getTenant(createModelDto.project_id);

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
          table[field.type](field.physical_name);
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
    const insertedFields = createModelDto.fields.map(async (field) => {
      const [insertedField] = await this.database
        .connection('model_fields')
        .insert({
          description: field.description,
          model_id: insertedModel.id,
          logical_name: field.logical_name,
          physical_name: field.physical_name,
        })
        .returning('*');

      return insertedField;
    });

    const modelFieldsData = await connection('model_fields')
      .select()
      .where({ model_id: insertedModel.id });

    console.log({ insertedFields, modelFieldsData });

    return {
      id: insertedModel.id,
      physical_name: insertedModel.physical_name,
      login_name: insertedModel.logical_name,
      descrption: insertedModel.description,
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
