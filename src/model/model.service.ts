import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { CreateModelDto, Field } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';

@Injectable()
export class ModelService {
  constructor(private database: DatabaseService) {}

  /**
   * 1. Ottenere la connessione al database
   * 2. Creare la query
   * 3. Eseguire la query
   * 4. Restituire lo schema della tabella
   *
   * @param createModelDto DTO
   * @returns created object
   */
  async create(createModelDto: CreateModelDto) {
    const createTableQuery = `CREATE TABLE IF NOT EXISTS "${
      createModelDto.physic_name
    }" (
      id serial PRIMARY KEY,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP, ${createFields(
        createModelDto.fields,
      )}
    )`;
    await this.database.pool.query(createTableQuery);

    await this.database.pool.query(`
        INSERT INTO "content_model" (logic_name, physic_name, description)
        VALUES ('${createModelDto.logic_name}', '${createModelDto.physic_name}', '${createModelDto.description}');
      `);

    const contentModelData = await this.database.pool.query(`
        SELECT * FROM "content_model" WHERE physic_name = '${createModelDto.physic_name}';
    `);
    const contentModel = contentModelData.rows[0];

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

  findAll() {
    const query = `SELECT * FROM "content_model"`;

    return `This action returns all model`;
  }

  findOne(id: number) {
    return `This action returns a #${id} model`;
  }

  update(id: number, updateModelDto: UpdateModelDto) {
    return `This action updates a #${id} model`;
  }

  /**
   * 1. rimuovere il modello dalla tabella content_model
   * 2. rimuovere la tabella dal database
   *
   * @param id
   * @returns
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
