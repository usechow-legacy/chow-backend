import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CreateContentDto, UpdateContentDto } from './dto';

@Injectable()
export class ContentService {
  constructor(private database: DatabaseService) {}

  async create(
    projectId: number,
    physicalName: string,
    createContentDto: CreateContentDto,
  ) {
    const connection = this.database.getTenant(projectId);

    const data = {};
    Object.keys(createContentDto).forEach(
      (key) => (data[key] = createContentDto[key]),
    );

    const [result] = await connection(physicalName).insert(data, '*');
    return result;
  }

  async findAll(projectId: number, physicalName: string) {
    const connection = this.database.getTenant(projectId);

    return connection(physicalName).select();
  }

  async findOne(projectId: number, physicalName: string, id: number) {
    const connection = this.database.getTenant(projectId);

    const [result] = await connection(physicalName).select().where({ id });
    return result;
  }

  // TODO: implement update
  update(
    projectId: number,
    physicalName: string,
    id: number,
    updateContentDto: UpdateContentDto,
  ) {
    const connection = this.database.getTenant(projectId);

    return `This action updates a #${id} content`;
  }

  async remove(projectId: number, physicalName: string, id: number) {
    const connection = this.database.getTenant(projectId);

    const [result] = await connection(physicalName).where({ id }).del('*');

    return result;
  }
}
