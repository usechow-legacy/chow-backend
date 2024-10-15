import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import constants from 'src/constants';
import { validateContentDtoField } from 'src/content/content.utils';
import { DatabaseService } from 'src/database/database.service';
import { Project } from 'src/projects/entities';
import { FieldTypeEnum, fieldTypes, getFieldTypeById } from '../constants/fieldTypes';
import { CreateFieldDto, UpdateFieldDto, UpdateModelDto } from './dto';
import { FieldType, Model, ModelType } from './entities';
import { checkIfModelExists, createModelTable, insertModel } from './models.utils';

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

  async findAll(project: Project) {
    return this.databaseService.connection
      .withSchema(project.physical_name)
      .select('id', 'logical_name', 'physical_name', 'description', 'section_id')
      .from(constants.database.tables.tenant.models)
      .orderBy('id');
  }

  async findOne(project: Project, modelPhysicalName: string) {
    const [model] = await this.databaseService.connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.models)
      .select('*')
      .where({ physical_name: modelPhysicalName });

    if (!model) {
      throw new NotFoundException({ message: 'Model not found', project, modelPhysicalName });
    }

    const fields = await this.databaseService.connection
      .withSchema(project.physical_name)
      .select('*')
      .from(constants.database.tables.tenant.model_fields)
      .where({ model_id: model.id })
      .orderBy('id');

    for (let i = 0; i < fields.length; i++) {
      const field = fields[i];

      if (field.type === FieldTypeEnum.RELATION) {
        const relation = await this.getRelation(project.physical_name, field.physical_name);

        fields[i].relation = {
          id: relation.id,
          physical_name: relation.fieldPhysicalName,
          display_field: relation.displayFieldPhysicalName,
          relation_type: relation.type,
          destination_model: relation.destinationModelPhysicalName,
          relation_table: relation.relationTable,
        };
      }
    }

    return { ...model, fields };
  }

  async create(project: Project, model: ModelType) {
    const modelExists = await checkIfModelExists(
      this.databaseService.connection.withSchema(project.physical_name),
      model.physicalName,
    );
    if (modelExists) throw new ConflictException(['Model already exists']);

    if (model.sectionId) {
      const [sectionExists] = await this.databaseService.connection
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
    }

    try {
      let insertedModel;

      await this.databaseService.connection.transaction(async (trx) => {
        await createModelTable(trx, project.physical_name, model);
        insertedModel = await insertModel(this.logger, trx.withSchema(project.physical_name), model);
      });

      return Model.toJson(insertedModel);
    } catch (error) {
      this.logger.error({ error: error.message, stack: error.stack });
      throw new InternalServerErrorException(error);
    }
  }

  async update(project: Project, modelPhysicalName: string, updateModelDto: UpdateModelDto) {
    const [model] = await this.databaseService.connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.models)
      .select('*')
      .where({ physical_name: modelPhysicalName });

    if (!model) throw new NotFoundException(['Model not found']);

    const modelChanges = {};

    if (updateModelDto.section_id || updateModelDto.section_id == 0) {
      const [sectionExists] = await this.databaseService.connection
        .withSchema(project.physical_name)
        .from(constants.database.tables.tenant.sections)
        .select()
        .where({ id: updateModelDto.section_id });

      if (!sectionExists) throw new NotFoundException(['Section with provided id not found']);

      modelChanges['section_id'] = updateModelDto.section_id;
    } else if (updateModelDto.section_id === null) {
      modelChanges['section_id'] = null;
    }

    if (updateModelDto.physical_name && updateModelDto.physical_name !== modelPhysicalName) {
      const [physicalNameAlredyExists] = await this.databaseService.connection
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

      await this.databaseService.connection.transaction(async (trx) => {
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

  async remove(project: Project, modelPhysicalName: string) {
    const [model] = await this.databaseService.connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.models)
      .select('models.*', 'relations.id AS has_rel')
      .leftJoin(constants.database.tables.tenant.relations, 'models.physical_name', 'relations.source_model')
      .where({ physical_name: modelPhysicalName });

    if (!model) throw new NotFoundException(['Model not found']);

    // if (model.has_rel) throw new ConflictException(['Model has associated relations']);

    delete model.has_rel;

    try {
      let deletedModel;

      await this.databaseService.connection.transaction(async (trx) => {
        // Check if there's any relation fields inside this model
        let deletedRelations = await trx
          .withSchema(project.physical_name)
          .from('relations')
          .del()
          .where({ source_model: modelPhysicalName })
          .returning('*');

        deletedRelations.forEach(
          async (r) => await trx.schema.withSchema(project.physical_name).dropTable(r.relation_table),
        );

        // Check if there's any relation fields that point to this
        // field and if so, delete those relations
        deletedRelations = await trx
          .withSchema(project.physical_name)
          .from(constants.database.tables.tenant.relations)
          .where({
            destination_model: modelPhysicalName,
          })
          .del()
          .returning('*');

        deletedRelations.forEach(async (r) => {
          await trx.schema.withSchema(project.physical_name).dropTable(r.relation_table);
          await trx
            .withSchema(project.physical_name)
            .from(constants.database.tables.tenant.model_fields)
            .where({ physical_name: r.field })
            .del();
          await trx.schema.withSchema(project.physical_name).alterTable(`m_${r.source_model}`, (table) => {
            table.dropColumn(r.field);
          });
        });

        await trx
          .withSchema(project.physical_name)
          .from('model_fields')
          .del()
          .where({ model_id: model.id })
          .returning('*');

        [deletedModel] = await trx
          .withSchema(project.physical_name)
          .from('models')
          .del()
          .where({ id: model.id })
          .returning(['id', 'logical_name', 'physical_name', 'description', 'section_id']);

        await trx.schema.withSchema(project.physical_name).dropTable(`m_${modelPhysicalName}`);
      });

      return deletedModel;
    } catch (error) {
      this.logger.error({ error: error.message, stack: error.stack });
      throw new InternalServerErrorException(error);
    }
  }

  /**
   * Creates a new field in a specific model in a project.
   *
   * @param project - The project where the model exists.
   * @param createFieldDto - The data for creating the new field.
   *
   * @throws NotFoundException - If the model is not found.
   * @throws ConflictException - If the physical name provided already exists for the field in the model.
   * @throws BadRequestException - If the provided data is not valid for the field type.
   * @throws InternalServerErrorException - If an error occurs during the database transaction.
   *
   * @returns The newly created field.
   */
  async createField(project: Project, createFieldDto: CreateFieldDto) {
    // Get the model for the provided model_id.
    const [model] = await this.databaseService.connection.withSchema(project.physical_name).from('models').where({
      id: createFieldDto.model_id,
    });
    if (!model) {
      throw new NotFoundException(['model not found']);
    }

    const fieldType = getFieldTypeById(+createFieldDto.type_id);

    let target_model;

    // Validations for relation fields.
    if (fieldType.id === FieldTypeEnum.RELATION) {
      if (createFieldDto.default_value !== undefined) {
        throw new BadRequestException(['default could not be set in relation type field']);
      }
      if (!createFieldDto.destination_model) {
        throw new BadRequestException(['destination_model must be a valid model name']);
      }

      if (
        !createFieldDto.relation_type ||
        (createFieldDto.relation_type.toLowerCase() !== '1x1' &&
          createFieldDto.relation_type.toLowerCase() !== '1xn' &&
          createFieldDto.relation_type.toLowerCase() !== 'nxn')
      ) {
        throw new BadRequestException(['relation_type must be "1x1", "1xN" or "NxN"']);
      }
      createFieldDto.relation_type =
        createFieldDto.relation_type[0].toUpperCase() + 'x' + createFieldDto.relation_type[2].toUpperCase();

      if (!createFieldDto.display_field) {
        throw new BadRequestException(['display_field must be a valid field name']);
      }

      [target_model] = await this.databaseService.connection
        .withSchema(project.physical_name)
        .from(constants.database.tables.tenant.models)
        .where({
          physical_name: createFieldDto.destination_model,
        });

      if (!target_model) {
        throw new NotFoundException(['destination model not found']);
      }

      const [displayField] = await this.databaseService.connection
        .withSchema(project.physical_name)
        .from(constants.database.tables.tenant.model_fields)
        .where({
          physical_name: createFieldDto.display_field,
        });

      if (!displayField) throw new NotFoundException(['display_field provided is invalid']);

      if (displayField.model_id !== target_model.id)
        throw new BadRequestException(['display_field must belong to the relation target model']);

      if (displayField.type !== FieldTypeEnum.TEXT && displayField.type !== FieldTypeEnum.EMAIL)
        throw new BadRequestException(['display field-type can only be TEXT or EMAIL']);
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

    if (fieldType.id === FieldTypeEnum.UUID) {
      const [sourceField] = await this.databaseService.connection
        .withSchema(project.physical_name)
        .from('model_fields')
        .select('*')
        .where({ physical_name: createFieldDto.source_field, model_id: model.id });

      if (!sourceField) {
        throw new BadRequestException({
          message: 'Source field not found',
          input: { project, model, dto: createFieldDto },
        });
      }

      modelFieldRecord['source_field'] = sourceField.physical_name;
    }

    const [alreadyExistFieldPhysicalName] = await this.databaseService.connection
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

      await this.databaseService.connection.transaction(async (trx) => {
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
                  .inTable(`${project.physical_name}.m_${model.physical_name}`)
                  .onDelete('CASCADE');
                table.integer(target_model.physical_name).unsigned().notNullable();
                table
                  .foreign(target_model.physical_name)
                  .references('id')
                  .inTable(`${project.physical_name}.m_${target_model.physical_name}`)
                  .onDelete('CASCADE');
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
          destination_model: createFieldDto.destination_model,
          relation_type: createFieldDto.relation_type,
          display_field: createFieldDto.display_field,
        };

      return createdField;
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException(error);
    }
  }

  async updateField(
    project: Project,
    modelPhysicalName: string,
    fieldPhysicalName: string,
    updateFieldDto: UpdateFieldDto,
  ) {
    const [model] = await this.databaseService.connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.models)
      .select('*')
      .where({ physical_name: modelPhysicalName });

    if (!model) throw new NotFoundException(['Model not found']);

    const [field] = await this.databaseService.connection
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
      const [updatedField] = await this.databaseService.connection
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

    if (!model) throw new NotFoundException(['Model not found']);

    this.logger.info({
      context: 'models.service, removeField',
      message: 'Found model',
      data: { model },
    });

    const [field] = await this.databaseService.connection
      .withSchema(project.physical_name)
      .from(constants.database.tables.tenant.model_fields)
      .select('*')
      .where({ physical_name: fieldPhysicalName });

    if (!field) {
      throw new NotFoundException(['Field not found']);
    }

    try {
      await this.databaseService.connection.transaction(async (trx) => {
        // Check if there's any relation fields that point to this
        // field and if so, delete those relations
        const deletedRelations = await trx
          .withSchema(project.physical_name)
          .from(constants.database.tables.tenant.relations)
          .where({
            display_field: fieldPhysicalName,
          })
          .del()
          .returning('*');

        deletedRelations.forEach(async (r) => {
          await trx.schema.withSchema(project.physical_name).dropTable(r.relation_table);
          await trx
            .withSchema(project.physical_name)
            .from(constants.database.tables.tenant.model_fields)
            .where({ physical_name: r.field })
            .del();
          await trx.schema.withSchema(project.physical_name).alterTable(`m_${r.source_model}`, (table) => {
            table.dropColumn(r.field);
          });
        });

        // Remove relation if exists
        if (field.type === FieldTypeEnum.RELATION) {
          const [deletedRelation] = await trx
            .withSchema(project.physical_name)
            .from(constants.database.tables.tenant.relations)
            .del()
            .where({ source_model: modelPhysicalName, field: fieldPhysicalName })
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
        }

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
    relationTable: string;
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
      relationTable: relation.relation_table,
    };
  }
}
