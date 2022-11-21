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

  /**
   * Creates a new model.
   *
   * @param model Model to add
   * @returns Created Model schema
   * @author Mandeep Singh <sonomandeep@gmail.com>
   */
  async create(adminId: number, projectPhysicalName: string, model: ModelType) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const [project] = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .select('*')
      .join('project_admins', 'project_admins.project_id', 'projects.id')
      .where('project_admins.admin_id', adminId)
      .where('projects.physical_name', projectPhysicalName);

    if (!project) throw new ForbiddenException();

    const connection = this.databaseService.getTenant(project.id);

    const exists = await checkIfModelExists(connection, model.physicalName);
    if (exists) throw new ConflictException('Model already exists');

    try {
      await createModelTable(connection, model);
      const insertedModel = await insertModel(connection, model);

      return Model.toJson(insertedModel);
    } catch (error) {
      throw new InternalServerErrorException(error);
    }
  }

  /**
   * Searches all models
   *
   * @returns All models in database
   * @author Mandeep Singh <sonomandeep@gmail.com>
   */
  async findAll(adminId: number, projectPhysicalName: string) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const [project] = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .select('*')
      .join('project_admins', 'project_admins.project_id', 'projects.id')
      .where('project_admins.admin_id', adminId)
      .where('projects.physical_name', projectPhysicalName);

    if (!project) throw new ForbiddenException();

    const connection = this.databaseService.getTenant(project.id);
    const foundModels = await connection.from('models');
    const models = foundModels.map((model) => Model.fromJson(model));

    return models.map((model) => Model.toJson(model));
  }

  /**
   * Find one model by physical name
   *
   * @param physicalName Table physical name
   * @returns Table detail
   * @author Mandeep Singh <sonomandeep@gmail.com>
   */
  async findOne(projectId: number, physicalName: string) {
    const connection = this.databaseService.getTenant(projectId);

    //Search model by physic name
    const [model] = await connection
      .from('models')
      .where({ physical_name: physicalName });
    if (!model) {
      throw new NotFoundException('Model Not Found');
    }

    const fields = await connection
      .from('model_fields')
      .where({ model_id: model.id });

    const data = Model.fromJson({ ...model, fields });
    return Model.toJson(data);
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

  /**
   * Removes a model from database
   *
   * @param physicalName Table physical name
   * @returns null
   * @author Mandeep Singh <sonomandeep@gmail.com>
   */
  async remove(
    adminId: number,
    projectPhysicalName: string,
    modelPhysicalName: string,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    const [project] = await this.databaseService
      .connection(constants.database.tables.main.projects)
      .select('*')
      .join('project_admins', 'project_admins.project_id', 'projects.id')
      .where('project_admins.admin_id', adminId)
      .where('projects.physical_name', projectPhysicalName);

    if (!project) throw new ForbiddenException();

    const connection = this.databaseService.getTenant(project.id);

    const [model] = await connection(constants.database.tables.tenant.models)
      .select('*')
      .where({ physical_name: modelPhysicalName });

    if (!model) throw new NotFoundException('Model not found');

    try {
      await connection.schema.dropTable(`m_${modelPhysicalName}`);

      await connection
        .from('model_fields')
        .delete()
        .where({ model_id: model.id });

      await connection.from('models').delete().where({ id: model.id });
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

    let field;
    try {
      const [project] = await this.databaseService
        .connection(constants.database.tables.main.projects)
        .select('*')
        .join('project_admins', 'project_admins.project_id', 'projects.id')
        .where('project_admins.admin_id', adminId)
        .where('projects.physical_name', projectPhysicalName);

      if (!project) throw new ForbiddenException();

      const projectDb = this.databaseService.getTenant(project.id);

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
        [field] = await projectDb(constants.database.tables.tenant.model_fields)
          .insert({
            logical_name: createFieldDto.logical_name,
            physical_name: createFieldDto.physical_name,
            type: +createFieldDto.type_id,
            model_id: createFieldDto.model_id,
            required: createFieldDto.required,
          })
          .returning('*');
      } catch (error) {
        throw new InternalServerErrorException();
      }

      try {
        await projectDb.raw(
          `ALTER TABLE "m_${model.physical_name}" ADD ${
            createFieldDto.physical_name
          } ${fieldTypePhysicalName} DEFAULT ${
            createFieldDto.default_value
              ? `'${createFieldDto.default_value}'`
              : 'NULL'
          };`,
        );
      } catch (error) {
        await projectDb
          .from('model_fields')
          .delete()
          .where('physical_name', createFieldDto.physical_name);

        throw new InternalServerErrorException();
      }
    } catch (error) {
      console.log({ error });

      throw error;
    }

    return field;
  }

  async removeField(
    projectId: number,
    physicalName: string,
    fieldName: string,
  ) {
    // Elimino il model_field dalla tabella ( modelId e physicalName )
    // Modifico la tabella per eliminare il campo

    const connection = this.databaseService.getTenant(projectId);

    const [model] = await connection(
      constants.database.tables.tenant.models,
    ).where({
      physical_name: physicalName,
    });
    if (!model) {
      throw new NotFoundException('Model not found');
    }

    const [foundField] = await connection(
      constants.database.tables.tenant.model_fields,
    ).where({
      model_id: model.id,
      physical_name: fieldName,
    });
    if (!foundField) {
      throw new NotFoundException('Field not found');
    }

    try {
      await connection.schema.alterTable(physicalName, (table) => {
        table.dropColumn(fieldName);
      });
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException('Error removing field');
    }

    const [deletedField] = await connection(
      constants.database.tables.tenant.model_fields,
    )
      .where({ model_id: model.id, physical_name: fieldName })
      .del()
      .returning('*');

    return deletedField;
  }

  /**
   * Finds all field types
   *
   * @returns All field types
   */
  findFieldTypes(): FieldType[] {
    return fieldTypes;
  }
}
