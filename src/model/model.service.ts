import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { CreateModelDto, Field } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';

@Injectable()
export class ModelService {
  constructor(private database: DatabaseService) {}

  /**
   * Creates a new model
   *
   * @param createModelDto DTO
   * @returns Created Model schema
   * @author Mandeep Singh <sonomandeep@gmail.com>
   */
  async create(createModelDto: CreateModelDto) {
    // Creates Model Table
    const createTableQuery = `CREATE TABLE IF NOT EXISTS "${
      createModelDto.physic_name
    }" (
      id serial PRIMARY KEY,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP, ${createFields(
        createModelDto.fields,
      )}
    )`;
    await this.database.pool.query(createTableQuery);

    // Inserts the new model in content_model table
    await this.database.pool.query(`
        INSERT INTO "content_model" (logic_name, physic_name, description)
        VALUES ('${createModelDto.logic_name}', '${createModelDto.physic_name}', '${createModelDto.description}');
      `);

    const contentModelData = await this.database.pool.query(`
        SELECT * FROM "content_model" WHERE physic_name = '${createModelDto.physic_name}';
    `);
    const contentModel = contentModelData.rows[0];

    // Inserts new fields in model_field table
    createModelDto.fields.forEach(async (field) => {
      await this.database.pool.query(`
          INSERT INTO "model_field" (content_model_fk, logic_name, physic_name, description)
          VALUES (${contentModel.id}, '${field.logic_name}', '${field.physic_name}', '${field.description}');
      `);
    });

    const modelFieldsData = await this.database.pool.query(
      `SELECT * FROM "model_field"
      WHERE content_model_fk = ${contentModel.id}`,
    );

    return {
      id: contentModel.id,
      physic_name: contentModel.physic_name,
      login_name: contentModel.logic_name,
      descrption: contentModel.description,
      fields: modelFieldsData.rows.map((field) => {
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
    const models = await this.database.pool.query(
      `SELECT * FROM "content_model"`,
    );

    const data = await Promise.all(
      models.rows.map(async (model) => {
        const fields = await this.database.pool.query(
          `SELECT * FROM "model_field" WHERE content_model_fk = ${model.id}`,
        );
        console.log(fields.rows);

        return { ...model, fields: fields.rows };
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
    const queryResult = await this.database.pool.query(`
      SELECT * FROM "content_model" WHERE physic_name = '${physicName}'
    `);

    // If content_model with this name doesn't exists
    if (queryResult.rows.length === 0) {
      throw new Error('Model Not Found');
    }
    const model = queryResult.rows[0];

    // Search model_fields by content_model id
    const fieldsResponse = await this.database.pool.query(`
      SELECT * FROM "model_field" WHERE content_model_fk = '${model.id}'
    `);
    const fields = fieldsResponse.rows;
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
    await this.database.pool.query(`
      DELETE FROM content_model
      WHERE physic_name = '${physicName}';
    `);

    // Rimuovo la tabella dal database
    await this.database.pool.query(`DROP TABLE ${physicName}`);

    return null;
  }
}

const dataTypes = {
  STRING: 'VARCHAR(255)',
  TEXT: 'TEXT',
};

const createFields = (fields: Field[]) => {
  const fieldsQuery = fields.map(
    (field) =>
      `\n${field.physic_name} ${dataTypes[field.type]} ${
        field.required && 'NOT NULL'
      }`,
  );

  return fieldsQuery;
};
