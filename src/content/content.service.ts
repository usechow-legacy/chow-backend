import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import constants from 'src/constants';
import { getFieldTypeById } from 'src/constants/fieldTypes';
import { DatabaseService } from '../database/database.service';
import { CreateContentDto } from './dto/index';

@Injectable()
export class ContentService {
  constructor(private databaseService: DatabaseService) {}

  async findOne(
    adminId: number,
    projectPhysicalName: string,
    modelId: number,
    contentId: number,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    if (!modelId)
      throw new BadRequestException(['model id must be present in the header']);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [model] = await projectDb(
      constants.database.tables.tenant.models,
    ).where({
      id: modelId,
    });

    if (!model) throw new NotFoundException(['model not found']);

    const [contentRequested] = await projectDb(
      `m_${model.physical_name}`,
    ).where({
      id: contentId,
    });

    if (!contentRequested) throw new NotFoundException(['content not found']);

    return contentRequested;
  }

  async findAll(adminId: number, projectPhysicalName: string, modelId: number) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    if (!modelId)
      throw new BadRequestException(['model id must be present in the header']);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [model] = await projectDb(
      constants.database.tables.tenant.models,
    ).where({
      id: modelId,
    });

    if (!model) throw new NotFoundException(['model not found']);

    try {
      return await projectDb(`m_${model.physical_name}`);
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException();
    }
  }

  async create(
    adminId: number,
    projectPhysicalName: string,
    modelId: number,
    createContentDto: CreateContentDto,
  ) {
    if (!projectPhysicalName)
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);

    if (!modelId)
      throw new BadRequestException(['model id must be present in the header']);

    const projectDb = await this.databaseService.getProjectDb(
      projectPhysicalName,
      adminId,
    );

    if (!projectDb) throw new ForbiddenException();

    const [model] = await projectDb(
      constants.database.tables.tenant.models,
    ).where({
      id: modelId,
    });

    if (!model) throw new NotFoundException(['model not found']);

    const modelFields = await projectDb(
      constants.database.tables.tenant.model_fields,
    ).where({
      model_id: modelId,
    });

    const contentRow = {};

    for (const field of modelFields) {
      const fieldName = field.physical_name;

      if (!(fieldName in createContentDto)) {
        if (!field.required) continue;

        throw new BadRequestException([`${fieldName} is a required field`]);
      }

      const fieldType = getFieldTypeById(+field.type);

      if (typeof createContentDto[fieldName] !== fieldType.jsVarType)
        throw new BadRequestException([
          `${fieldName} data-type must be '${
            fieldType.jsVarType
          }', not '${typeof createContentDto[fieldName]}'`,
        ]);

      contentRow[fieldName] = createContentDto[fieldName];
    }

    try {
      const insertedContent = await projectDb(`m_${model.physical_name}`)
        .insert(contentRow)
        .returning('*');

      return insertedContent;
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException();
    }
  }
}
