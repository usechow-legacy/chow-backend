import {
  ConflictException,
  NotFoundException,
  Injectable,
  InternalServerErrorException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import constants from 'src/constants';
import { fieldTypes, getFieldTypeById } from '../constants/fieldTypes';
import { DatabaseService } from '../database/database.service';
import { CreateFieldDto, UpdateModelDto } from './dto';
import { FieldType, ModelField, Model, ModelType } from './entities';
import {
  checkIfModelExists,
  createModelTable,
  insertModel,
  insertField,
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

    const foundModels = await projectDb.from(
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

    const [model] = await projectDb
      .select('*')
      .from(constants.database.tables.tenant.models)
      .where({ physical_name: modelPhysicalName });

    if (!model) {
      throw new NotFoundException('Model Not Found');
    }

    const fields = await projectDb
      .from(constants.database.tables.tenant.model_fields)
      .where({ model_id: model.id });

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

    const exists = await checkIfModelExists(projectDb, model.physicalName);
    if (exists) throw new ConflictException('Model already exists');

    const [modelExists] = await projectDb(
      constants.database.tables.tenant.sections,
    )
      .select('*')
      .where({ id: model.sectionId });

    if (!modelExists)
      throw new NotFoundException([
        'section with the provided id does not exist',
      ]);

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

    if (!model) throw new NotFoundException('Model not found');

    const modelChanges = {};

    if (updateModelDto.section_id || updateModelDto.section_id == 0) {
      const [sectionExists] = await projectDb(
        constants.database.tables.tenant.sections,
      )
        .select()
        .where({ id: updateModelDto.section_id });

      if (!sectionExists)
        throw new NotFoundException('Section with provided id not found');

      modelChanges['section_id'] = updateModelDto.section_id;
    }

    if (updateModelDto.physical_name) {
      const [physicalNameAlredyExists] = await projectDb(
        constants.database.tables.tenant.models,
      )
        .select('*')
        .where({ physical_name: updateModelDto.physical_name });

      if (physicalNameAlredyExists)
        throw new ConflictException(
          'Model with the physical name provided already exists',
        );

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
          await trx.raw(
            `ALTER TABLE "m_${modelPhysicalName}" RENAME TO "m_${modelChanges['physical_name']}";`,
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

    if (!model) throw new NotFoundException('Model not found');

    try {
      let deletedModel;

      await projectDb.transaction(async (trx) => {
        await trx.schema.dropTable(`m_${modelPhysicalName}`);

        await trx.from('model_fields').delete().where({ model_id: model.id });

        [deletedModel] = await trx
          .from('models')
          .delete()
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

    const fieldTypePhysicalName = getFieldTypeById(
      +createFieldDto.type_id,
    ).physicalName;

    if (!fieldTypePhysicalName)
      throw new InternalServerErrorException(
        'field type physicalName is not set',
      );

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [model] = await projectDb
      .from('models')
      .where({ id: createFieldDto.model_id });

    if (!model) {
      throw new NotFoundException('Model not found');
    }

    const alreadyExistFieldPhysicalName = await projectDb
      .from('model_fields')
      .select('*')
      .where('physical_name', createFieldDto.physical_name);

    // Checks every fields with same physical name
    for (let i = 0; i < alreadyExistFieldPhysicalName.length; i++) {
      if (
        alreadyExistFieldPhysicalName &&
        alreadyExistFieldPhysicalName[i].model_id == createFieldDto.model_id
      )
        throw new ConflictException('Physical name provided already exists');
    }

    try {
      getFieldTypeById(+createFieldDto.type_id);
    } catch (error) {
      throw error;
    }

    try {
      let createdField;

      await projectDb.transaction(async (trx) => {
        [createdField] = await trx(
          constants.database.tables.tenant.model_fields,
        )
          .insert({
            logical_name: createFieldDto.logical_name,
            physical_name: createFieldDto.physical_name,
            type: +createFieldDto.type_id,
            model_id: createFieldDto.model_id,
            required: createFieldDto.required,
          })
          .returning('*');

        await trx.raw(
          `ALTER TABLE "m_${model.physical_name}" ADD ${
            createFieldDto.physical_name
          } ${fieldTypePhysicalName} DEFAULT ${
            createFieldDto.default_value
              ? `'${createFieldDto.default_value}'`
              : 'NULL'
          };`,
        );
      });

      return createdField;
    } catch (error) {
      throw new InternalServerErrorException(error);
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
