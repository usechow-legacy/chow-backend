import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Knex } from 'knex';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import constants from 'src/constants';
import { validateContentDtoField } from 'src/content/content.utils';
import { DatabaseService } from 'src/database/database.service';
import { Project } from 'src/projects/entities';
import { FieldTypeEnum, fieldTypes, getFieldTypeById } from '../constants/fieldTypes';
import { CreateFieldDto, UpdateFieldDto, UpdateModelDto } from './dto';
import { FieldType, Model, ModelType } from './entities';
import { checkIfModelExists, createModelTable, insertModel, removeFieldsRelations } from './models.utils';

@Injectable()
export class ModelsService {
  constructor(
    private databaseService: DatabaseService,
    @InjectPinoLogger(ModelsService.name)
    private readonly logger: PinoLogger,
  ) {}

  findFieldTypes(): FieldType[] {
    return fieldTypes;
  }

  async findAll(connection: Knex, project: Project) {
    return this.databaseService.connection
      .withSchema(project.physical_name)
      .select('id', 'logical_name', 'physical_name', 'description', 'section_id')
      .from(constants.database.tables.tenant.models);
  }

  async findOne(connection: Knex, project: Project, modelPhysicalName: string) {
    const [model] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.models)
      .select('*')
      .where({ physical_name: modelPhysicalName });

    if (!model) {
      throw new NotFoundException(['Model Not Found']);
    }

    const fields = await connection
      .withSchema(project.physical_name)
      .select('*')
      .from(constants.database.tables.tenant.model_fields)
      .where({ model_id: model.id });

    for (let i = 0; i < fields.length; i++) {
      const field = fields[i];

      if (field.type === FieldTypeEnum.RELATION) {
        const relation = await this.getRelation(project.physical_name, field.physical_name);

        fields[i].relation = {
          id: relation.id,
          physical_name: relation.fieldPhysicalName,
          relation_label_field_id: relation.displayFieldPhysicalName,
          relation_model_id: relation.destinationModelPhysicalName,
          relation_type: relation.type,
        };
      }
    }

    return { ...model, fields };
  }

  async create(connection: Knex, project: Project, model: ModelType) {
    const modelExists = await checkIfModelExists(connection.withSchema(project.physical_name), model.physicalName);
    if (modelExists) throw new ConflictException(['Model already exists']);

    const [sectionExists] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.sections)
      .select('*')
      .where({ id: model.sectionId });

    if (!sectionExists) {
      throw new NotFoundException(['Section with provided id not found']);
    }

    if (sectionExists.section_for !== 'model') {
      // eslint-disable-next-line quotes
      throw new BadRequestException(["This section wasn't mean for model!"]);
    }
    try {
      let insertedModel;

      await connection.transaction(async (trx) => {
        await createModelTable(trx, project.physical_name, model);
        insertedModel = await insertModel(trx.withSchema(project.physical_name), model);
      });

      return Model.toJson(insertedModel);
    } catch (error) {
      this.logger.error({ error: error.message, stack: error.stack });
      throw new InternalServerErrorException(error);
    }
  }

  async update(connection: Knex, project: Project, modelPhysicalName: string, updateModelDto: UpdateModelDto) {
    const [model] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.models)
      .select('*')
      .where({ physical_name: modelPhysicalName });

    if (!model) throw new NotFoundException(['Model not found']);

    const modelChanges = {};

    if (updateModelDto.section_id || updateModelDto.section_id == 0) {
      const [sectionExists] = await connection
        .withSchema(project.physical_name)
        .from(constants.database.tables.tenant.sections)
        .select()
        .where({ id: updateModelDto.section_id });

      if (!sectionExists) throw new NotFoundException(['Section with provided id not found']);

      modelChanges['section_id'] = updateModelDto.section_id;
    }

    if (updateModelDto.physical_name && updateModelDto.physical_name !== modelPhysicalName) {
      const [physicalNameAlredyExists] = await connection
        .withSchema(project.physical_name)
        .from(constants.database.tables.tenant.models)
        .select('*')
        .where({ physical_name: updateModelDto.physical_name });

      if (physicalNameAlredyExists)
        throw new ConflictException(['Model with the physical name provided already exists']);

      modelChanges['physical_name'] = updateModelDto.physical_name;
    }

    if (updateModelDto.description) modelChanges['description'] = updateModelDto.description;

    if (updateModelDto.logical_name) modelChanges['logical_name'] = updateModelDto.logical_name;

    try {
      let modelUpdated;

      await connection.transaction(async (trx) => {
        if (modelChanges['physical_name']) {
          await trx.schema
            .withSchema(project.physical_name)
            .renameTable(`m_${modelPhysicalName}`, `m_${modelChanges['physical_name']}`);
        }

        [modelUpdated] = await trx
          .withSchema(project.physical_name)
          .from(constants.database.tables.tenant.models)
          .where({ physical_name: modelPhysicalName })
          .update({ ...modelChanges })
          .returning(['id', 'logical_name', 'physical_name', 'description', 'section_id']);
      });

      return modelUpdated;
    } catch (error) {
      throw new InternalServerErrorException(error);
    }
  }

  async remove(connection: Knex, project: Project, modelPhysicalName: string) {
    const [model] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.models)
      .select('models.*', 'relation_definitions.id AS has_rel')
      .leftJoin(constants.database.tables.tenant.relation_definitions, 'models.id', 'relation_definitions.model')
      .where({ physical_name: modelPhysicalName });

    if (!model) throw new NotFoundException(['Model not found']);

    if (model.has_rel) throw new ConflictException(['Model has associated relations']);

    delete model.has_rel;

    await connection.withSchema(project.physical_name).from(constants.database.tables.tenant.models);

    try {
      let deletedModel;

      await connection.transaction(async (trx) => {
        await trx.schema.withSchema(project.physical_name).dropTable(`m_${modelPhysicalName}`);

        const deletedModelFields = await trx
          .withSchema(project.physical_name)
          .from('model_fields')
          .del()
          .where({ model_id: model.id })
          .returning('*');

        const deletedModelFieldsIds = deletedModelFields.map((obj) => obj.id);

        await removeFieldsRelations(trx, project.physical_name, deletedModelFieldsIds);

        [deletedModel] = await trx
          .withSchema(project.physical_name)
          .from('models')
          .del()
          .where({ id: model.id })
          .returning(['id', 'logical_name', 'physical_name', 'description', 'section_id']);
      });

      return deletedModel;
    } catch (error) {
      this.logger.error({ error: error.message, stack: error.stack });
      throw new InternalServerErrorException(error);
    }
  }

  async createField(connection: Knex, project: Project, createFieldDto: CreateFieldDto) {
    const [model] = await connection.withSchema(project.physical_name).from('models').where({
      id: createFieldDto.model_id,
    });

    if (!model) {
      throw new NotFoundException(['model not found']);
    }

    const fieldType = getFieldTypeById(+createFieldDto.type_id);

    let target_model;

    // If fieldType id is 7 (relation), check if there is a valid target_model_id and relation_label
    if (fieldType.id === FieldTypeEnum.RELATION) {
      if (createFieldDto.default_value !== undefined) {
        throw new BadRequestException(['default could not be set in relation type field']);
      }

      if (!createFieldDto.relation_model_id) {
        throw new BadRequestException(['relation_model_id must be a number conforming to the specified constraints']);
      }

      if (
        !createFieldDto.relation_type ||
        (!createFieldDto.relation_type.toLowerCase().includes('1x1') &&
          !createFieldDto.relation_type.toLowerCase().includes('1xn') &&
          !createFieldDto.relation_type.toLowerCase().includes('nxn'))
      ) {
        throw new BadRequestException(['relation_type must be "1x1", "1xN" or "NxN"']);
      }
      createFieldDto.relation_type =
        createFieldDto.relation_type[0].toUpperCase() + 'x' + createFieldDto.relation_type[2].toUpperCase();

      if (!createFieldDto.relation_label_field_id) {
        throw new BadRequestException([
          'relation_label_field_id must be a number conforming to the specified constraints',
        ]);
      }

      [target_model] = await connection
        .withSchema(project.physical_name)
        .from(constants.database.tables.tenant.models)
        .where({
          id: createFieldDto.relation_model_id,
        });

      if (!target_model) {
        throw new NotFoundException(['relation model not found']);
      }

      const [labelMf] = await connection
        .withSchema(project.physical_name)
        .from(constants.database.tables.tenant.model_fields)
        .where({
          id: +createFieldDto.relation_label_field_id,
        });

      if (!labelMf) throw new NotFoundException(['relation_label_field_id provided is invalid']);

      if (labelMf.model_id != createFieldDto.relation_model_id)
        throw new BadRequestException(['relation_label_field_id must belong to the relation target model']);

      if (labelMf.type != 0 && labelMf.type != 2)
        throw new BadRequestException(['relation_label_field_id field-type can only be "Testo" or "Email"']);
    }

    const modelFieldRecord = {
      logical_name: createFieldDto.logical_name,
      physical_name: createFieldDto.physical_name,
      description: createFieldDto.description,
      type: +createFieldDto.type_id,
      model_id: createFieldDto.model_id,
      required: createFieldDto.required,
      placeholder: createFieldDto.placeholder,
    };

    if (fieldType.id === FieldTypeEnum.MEDIA) {
      if (createFieldDto.multiple_values === undefined)
        throw new BadRequestException(['field "multiple_values" must be provided in case of field type "media"']);

      modelFieldRecord['multiple_values'] = createFieldDto.multiple_values;
    }

    const [alreadyExistFieldPhysicalName] = await connection
      .withSchema(project.physical_name)
      .from('model_fields')
      .select('*')
      .where({
        physical_name: createFieldDto.physical_name,
        model_id: createFieldDto.model_id,
      });

    if (alreadyExistFieldPhysicalName) throw new ConflictException(['Physical name provided already exists']);

    if (createFieldDto.default_value) {
      try {
        validateContentDtoField(modelFieldRecord, createFieldDto.default_value);
      } catch (error) {
        throw new BadRequestException(
          `'default_value' provided is not valid for field-type '${fieldType.logicalName}'`,
        );
      }
    }

    try {
      let createdField;

      await connection.transaction(async (trx) => {
        [createdField] = await trx
          .withSchema(project.physical_name)
          .into(constants.database.tables.tenant.model_fields)
          .insert(modelFieldRecord)
          .returning('*');

        await trx.raw(
          `ALTER TABLE "${project.physical_name}"."m_${model.physical_name}" ADD ${createFieldDto.physical_name} ${
            fieldType.physicalName
          } DEFAULT ${createFieldDto.default_value ? `'${createFieldDto.default_value}'` : 'NULL'};`,
        );

        if (fieldType.id === FieldTypeEnum.RELATION) {
          await trx.schema
            .withSchema(project.physical_name)
            .createTable(
              `r_${model.physical_name}_${target_model.physical_name}_${createdField.physical_name}`,
              (table) => {
                table.increments('id');
                table.integer(model.physical_name).unsigned().notNullable();
                table
                  .foreign(model.physical_name)
                  .references('id')
                  .inTable(`${project.physical_name}.m_${model.physical_name}`);
                table.integer(target_model.physical_name).unsigned().notNullable();
                table
                  .foreign(target_model.physical_name)
                  .references('id')
                  .inTable(`${project.physical_name}.m_${target_model.physical_name}`);
                table.timestamps(false, true);
              },
            );

          await trx
            .withSchema(project.physical_name)
            .into('relations')
            .insert({
              source_model: model.physical_name,
              destination_model: target_model.physical_name,
              type: createFieldDto.relation_type,
              field: createdField.physical_name,
              relation_table: `r_${model.physical_name}_${target_model.physical_name}_${createdField.physical_name}`,
              display_field: createFieldDto.display_field,
            });
        }
      });

      if (createFieldDto.type_id === FieldTypeEnum.RELATION)
        return {
          ...createdField,
          relation_model_id: createFieldDto.relation_model_id,
          relation_type: createFieldDto.relation_type,
          relation_label_field_id: createFieldDto.relation_label_field_id,
        };

      return createdField;
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException(error);
    }
  }

  async updateField(
    connection: Knex,
    project: Project,
    modelPhysicalName: string,
    fieldPhysicalName: string,
    updateFieldDto: UpdateFieldDto,
  ) {
    const [model] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.models)
      .select('*')
      .where({ physical_name: modelPhysicalName });

    if (!model) throw new NotFoundException(['Model not found']);

    const [field] = await connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.model_fields)
      .select('*')
      .where({ physical_name: fieldPhysicalName });

    if (!field) throw new NotFoundException(['Field not found']);

    const fieldChanges = {};

    if (updateFieldDto.logical_name) fieldChanges['logical_name'] = updateFieldDto.logical_name;

    if (updateFieldDto.description) fieldChanges['description'] = updateFieldDto.description;

    if (updateFieldDto.placeholder !== undefined) fieldChanges['placeholder'] = updateFieldDto.placeholder;

    if (!Object.keys(fieldChanges).length)
      throw new BadRequestException(['At least one valid property must be provided']);

    try {
      const [updatedField] = await connection
        .withSchema(project.physical_name)
        .from(constants.database.tables.tenant.model_fields)
        .where({ physical_name: fieldPhysicalName })
        .update(fieldChanges)
        .returning('*');

      return updatedField;
    } catch (error) {
      throw new InternalServerErrorException([error]);
    }
  }

  /**
   * Removes a field from a specific model in a project.
   *
   * @param project - The project where the model and field exist.
   * @param modelPhysicalName - The physical name of the model.
   * @param fieldPhysicalName - The physical name of the field.
   *
   * @throws NotFoundException - If the model or field is not found.
   * @throws InternalServerErrorException - If an error occurs during the database transaction.
   */
  async removeField(project: Project, modelPhysicalName: string, fieldPhysicalName: string) {
    this.logger.info({
      message: 'models.service, removeField',
      data: { project, modelPhysicalName, fieldPhysicalName },
    });

    // Check if model exists
    const [model] = await this.databaseService.connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.models)
      .select('*')
      .where({ physical_name: modelPhysicalName });

    this.logger.info({
      context: 'models.service, removeField',
      message: 'Found model',
      data: { model },
    });

    if (!model) throw new NotFoundException(['Model not found']);

    try {
      await this.databaseService.connection.transaction(async (trx) => {
        // Remove relation if exists
        const [deletedRelation] = await trx
          .withSchema(project.physical_name)
          .from('relations')
          .del()
          .where({ field: fieldPhysicalName })
          .returning('*');

        this.logger.info({
          context: 'models.service, removeField',
          message: 'Found relation',
          data: { deletedRelation },
        });

        if (!deletedRelation) {
          throw new NotFoundException(['Relation not found']);
        }

        // Drop relation table if exists
        await trx.schema.withSchema(project.physical_name).dropTable(deletedRelation.relation_table);
        // Remove field
        await trx
          .withSchema(project.physical_name)
          .from(constants.database.tables.tenant.model_fields)
          .where({ model_id: model.id, physical_name: fieldPhysicalName })
          .del()
          .returning('*');
        // Drop field column in model table
        await trx.schema.withSchema(project.physical_name).alterTable(`m_${model.physical_name}`, (table) => {
          table.dropColumn(fieldPhysicalName);
        });
      });

      this.logger.info({
        context: 'models.service, removeField',
        message: 'Field removed successfully',
      });

      return;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;

      this.logger.error({
        context: 'models.service, removeField',
        message: 'Error removing field',
        data: {
          error: error.message,
          stack: error.stack,
        },
      });
      throw new InternalServerErrorException(error);
    }
  }

  async getRelation(
    projectPhysicalName: string,
    fieldPhysicalName: string,
  ): Promise<{
    id: number;
    fieldPhysicalName: string;
    displayFieldPhysicalName: string;
    destinationModelPhysicalName: string;
    type: string;
  }> {
    const [relation] = await this.databaseService.connection
      .withSchema(projectPhysicalName)
      .from('relations')
      .select('*')
      .where({ field: fieldPhysicalName });

    return {
      id: relation.id,
      fieldPhysicalName: relation.field,
      displayFieldPhysicalName: relation.display_field,
      destinationModelPhysicalName: relation.destination_model,
      type: relation.type,
    };
  }
}
