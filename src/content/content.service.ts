import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { UpdateContentDto } from './dto/update-content.dto';

@Injectable()
export class ContentService {
  constructor(private database: DatabaseService) {}

  async create(projectId: number, physicalName: string, createContentDto: any) {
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

  async findOne(model: string, id: number) {
    const [result] = await this.database
      .connection(model)
      .select()
      .where({ id });
    return result;
  }

  // TODO: implement update
  update(id: number, updateContentDto: UpdateContentDto) {
    return `This action updates a #${id} content`;
  }

  async remove(model: string, id: number) {
    const [result] = await this.database
      .connection(model)
      .where({ id })
      .del('*');

    return result;
  }
}
