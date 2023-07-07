import {
  ConflictException,
  NotFoundException,
  Injectable,
  InternalServerErrorException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import constants from 'src/constants';
import { validateContentDtoField } from 'src/content/content.utils';
import { fieldTypes, getFieldTypeById } from '../constants/fieldTypes';
import { DatabaseService } from '../database/database.service';
import { CreateFieldDto, UpdateFieldDto, UpdateModelDto } from './dto';
import { FieldType, Model, ModelType } from './entities';
import {
  checkIfModelExists,
  createModelTable,
  insertModel,
} from './models.utils';

@Injectable()
export class ModelsService {
  constructor(private databaseService: DatabaseService) {}

  findFieldTypes(): FieldType[] {
    return fieldTypes;
  }

  async findAll(adminId: number, projectPhysicalName: string) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const foundModels = await projectDb(
      constants.database.tables.tenant.models,
    );

    return foundModels;
  }

  async findOne(
    adminId: number,
    projectPhysicalName: string,
    modelPhysicalName: string,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [model] = await projectDb(constants.database.tables.tenant.models)
      .select('*')
      .where({ physical_name: modelPhysicalName });

    if (!model) {
      throw new NotFoundException(['Model Not Found']);
    }

    const fields = await projectDb(
      constants.database.tables.tenant.model_fields,
    ).where({ model_id: model.id });

    for (let i = 0; i < fields.length; i++) {
      const field = fields[i];

      if (field.type === 7) {
        const [relation_field] = await projectDb(
          constants.database.tables.tenant.relation_definitions,
        )
          .join(
            constants.database.tables.tenant.model_fields,
            'relation_definitions.relation_label_field_id',
            'model_fields.id',
          )
          .select('model_fields.*')
          .where({ field_id: field.id });

        fields[i].relation = {
          id: relation_field.id,
          physical_name: relation_field.physical_name,
        };
      }
    }

    return { ...model, fields };
  }

  async create(adminId: number, projectPhysicalName: string, model: ModelType) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const modelExists = await checkIfModelExists(projectDb, model.physicalName);
    if (modelExists) throw new ConflictException(['Model already exists']);

    const [sectionExists] = await projectDb(
      constants.database.tables.tenant.sections,
    )
      .select('*')
      .where({ id: model.sectionId });

    if (!sectionExists)
      throw new NotFoundException(['Section with provided id not found']);

    if (sectionExists.section_for !== 'model')
      throw new BadRequestException(["This section wasn't mean for model!"]);

    try {
      let insertedModel;

      await projectDb.transaction(async (trx) => {
        await createModelTable(trx, model);
        insertedModel = await insertModel(trx, model);
      });

      return Model.toJson(insertedModel);
    } catch (error) {
      throw new InternalServerErrorException(error);
    }
  }

  async update(
    adminId: number,
    projectPhysicalName: string,
    modelPhysicalName: string,
    updateModelDto: UpdateModelDto,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [model] = await projectDb(constants.database.tables.tenant.models)
      .select('*')
      .where({ physical_name: modelPhysicalName });

    if (!model) throw new NotFoundException(['Model not found']);

    const modelChanges = {};

    if (updateModelDto.section_id || updateModelDto.section_id == 0) {
      const [sectionExists] = await projectDb(
        constants.database.tables.tenant.sections,
      )
        .select()
        .where({ id: updateModelDto.section_id });

      if (!sectionExists)
        throw new NotFoundException(['Section with provided id not found']);

      modelChanges['section_id'] = updateModelDto.section_id;
    }

    if (
      updateModelDto.physical_name &&
      updateModelDto.physical_name !== modelPhysicalName
    ) {
      const [physicalNameAlredyExists] = await projectDb(
        constants.database.tables.tenant.models,
      )
        .select('*')
        .where({ physical_name: updateModelDto.physical_name });

      if (physicalNameAlredyExists)
        throw new ConflictException([
          'Model with the physical name provided already exists',
        ]);

      modelChanges['physical_name'] = updateModelDto.physical_name;
    }

    if (updateModelDto.description)
      modelChanges['description'] = updateModelDto.description;

    if (updateModelDto.logical_name)
      modelChanges['logical_name'] = updateModelDto.logical_name;

    try {
      let modelUpdated;

      await projectDb.transaction(async (trx) => {
        if (modelChanges['physical_name']) {
          await trx.schema.renameTable(
            `m_${modelPhysicalName}`,
            `m_${modelChanges['physical_name']}`,
          );
        }

        [modelUpdated] = await trx(constants.database.tables.tenant.models)
          .where({ physical_name: modelPhysicalName })
          .update({ ...modelChanges })
          .returning('*');
      });

      return modelUpdated;
    } catch (error) {
      throw new InternalServerErrorException(error);
    }
  }

  async remove(
    adminId: number,
    projectPhysicalName: string,
    modelPhysicalName: string,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [model] = await projectDb(constants.database.tables.tenant.models)
      .select('*')
      .where({ physical_name: modelPhysicalName });

    if (!model) throw new NotFoundException(['Model not found']);

    try {
      let deletedModel;

      await projectDb.transaction(async (trx) => {
        await trx.schema.dropTable(`m_${modelPhysicalName}`);

        await trx('model_fields').del().where({ model_id: model.id });

        [deletedModel] = await trx('models')
          .del()
          .where({ id: model.id })
          .returning('*');
      });

      return deletedModel;
    } catch (error) {
      throw new InternalServerErrorException(error);
    }
  }

  async createField(
    adminId: number,
    projectPhysicalName: string,
    createFieldDto: CreateFieldDto,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const fieldType = getFieldTypeById(+createFieldDto.type_id);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [model] = await projectDb('models').where({
      id: createFieldDto.model_id,
    });

    if (!model) {
      throw new NotFoundException(['model not found']);
    }

    // If fieldType id is 7 (relation), check if there is a valid target_model_id and relation_label
    if (fieldType.id === 7) {
      if (createFieldDto.default_value !== undefined) {
        throw new BadRequestException([
          'default could not be set in relation type field',
        ]);
      }

      if (!createFieldDto.relation_model_id) {
        throw new BadRequestException([
          'relation_model_id must be a number conforming to the specified constraints',
        ]);
      }

      if (
        !createFieldDto.relation_type ||
        (!createFieldDto.relation_type.toLowerCase().includes('1x1') &&
          !createFieldDto.relation_type.toLowerCase().includes('1xn') &&
          !createFieldDto.relation_type.toLowerCase().includes('nxn'))
      ) {
        throw new BadRequestException([
          "relation_type must be '1x1', '1xN' or 'NxN'",
        ]);
      }
      createFieldDto.relation_type =
        createFieldDto.relation_type[0].toUpperCase() +
        'x' +
        createFieldDto.relation_type[2].toUpperCase();

      if (!createFieldDto.relation_label_field_id) {
        throw new BadRequestException([
          'relation_label_field_id must be a number conforming to the specified constraints',
        ]);
      }

      const [target_model] = await projectDb(
        constants.database.tables.tenant.models,
      ).where({
        id: createFieldDto.relation_model_id,
      });

      if (!target_model) {
        throw new NotFoundException(['relation model not found']);
      }

      const [labelMf] = await projectDb(
        constants.database.tables.tenant.model_fields,
      ).where({ id: +createFieldDto.relation_label_field_id });

      if (!labelMf)
        throw new NotFoundException([
          `relation_label_field_id provided is invalid`,
        ]);

      if (labelMf.model_id != createFieldDto.relation_model_id)
        throw new BadRequestException([
          'relation_label_field_id must belong to the relation target model',
        ]);

      if (labelMf.type != 0 && labelMf.type != 2)
        throw new BadRequestException([
          `relation_label_field_id field-type can only be 'Testo' or 'Email'`,
        ]);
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

    if (fieldType.id === 6) {
      if (createFieldDto.multiple_values === undefined)
        throw new BadRequestException([
          `field 'multiple_values' must be provided in case of field type 'media'`,
        ]);

      modelFieldRecord['multiple_values'] = createFieldDto.multiple_values;
    }

    const [alreadyExistFieldPhysicalName] = await projectDb('model_fields')
      .select('*')
      .where({
        physical_name: createFieldDto.physical_name,
        model_id: createFieldDto.model_id,
      });

    if (alreadyExistFieldPhysicalName)
      throw new ConflictException(['Physical name provided already exists']);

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

      await projectDb.transaction(async (trx) => {
        [createdField] = await trx(
          constants.database.tables.tenant.model_fields,
        )
          .insert(modelFieldRecord)
          .returning('*');

        await trx.raw(
          `ALTER TABLE "m_${model.physical_name}" ADD ${
            createFieldDto.physical_name
          } ${fieldType.physicalName} DEFAULT ${
            createFieldDto.default_value
              ? `'${createFieldDto.default_value}'`
              : 'NULL'
          };`,
        );

        if (fieldType.id === 7) {
          await trx(
            constants.database.tables.tenant.relation_definitions,
          ).insert({
            source: createFieldDto.model_id,
            model: createFieldDto.relation_model_id,
            field_id: createdField.id,
            relation_type: createFieldDto.relation_type,
            relation_for: 'model',
            relation_label_field_id: createFieldDto.relation_label_field_id,
          });
        }
      });

      if (createFieldDto.type_id === 7)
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
    adminId: number,
    projectPhysicalName: string,
    modelPhysicalName: string,
    fieldPhysicalName: string,
    updateFieldDto: UpdateFieldDto,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [model] = await projectDb(constants.database.tables.tenant.models)
      .select('*')
      .where({ physical_name: modelPhysicalName });

    if (!model) throw new NotFoundException(['Model not found']);

    const [field] = await projectDb(
      constants.database.tables.tenant.model_fields,
    )
      .select('*')
      .where({ physical_name: fieldPhysicalName });

    if (!field) throw new NotFoundException(['Field not found']);

    const fieldChanges = {};

    if (updateFieldDto.logical_name)
      fieldChanges['logical_name'] = updateFieldDto.logical_name;

    if (updateFieldDto.description)
      fieldChanges['description'] = updateFieldDto.description;

    if (updateFieldDto.placeholder !== undefined)
      fieldChanges['placeholder'] = updateFieldDto.placeholder;

    if (!Object.keys(fieldChanges).length)
      throw new BadRequestException([
        'At least one valid property must be provided',
      ]);

    try {
      const [updatedField] = await projectDb(
        constants.database.tables.tenant.model_fields,
      )
        .where({ physical_name: fieldPhysicalName })
        .update(fieldChanges)
        .returning('*');

      return updatedField;
    } catch (error) {
      throw new InternalServerErrorException([error]);
    }
  }

  async removeField(
    adminId: number,
    projectPhysicalName: string,
    modelPhysicalName: string,
    fieldPhysicalName: string,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [model] = await projectDb(constants.database.tables.tenant.models)
      .select('*')
      .where({ physical_name: modelPhysicalName });

    if (!model) throw new NotFoundException(['Model not found']);

    try {
      let deletedField;
      await projectDb.transaction(async (trx) => {
        [deletedField] = await trx(
          constants.database.tables.tenant.model_fields,
        )
          .where({ model_id: model.id, physical_name: fieldPhysicalName })
          .del()
          .returning('*');

        if (!deletedField) throw new NotFoundException(['Field not found']);

        await trx.schema.alterTable(`m_${model.physical_name}`, (table) => {
          table.dropColumn(fieldPhysicalName);
        });
      });

      return deletedField;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;

      throw new InternalServerErrorException(error);
    }
  }
}
