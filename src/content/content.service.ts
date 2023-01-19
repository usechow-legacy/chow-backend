import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import constants from 'src/constants';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class ContentService {
  constructor(private databaseService: DatabaseService) {}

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
}
