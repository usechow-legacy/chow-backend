import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { UpdateContentDto } from './dto/update-content.dto';

@Injectable()
export class ContentService {
  constructor(private database: DatabaseService) {}

  async create(model: string, createContentDto: any) {
    const data = {};
    Object.keys(createContentDto).forEach(
      (key) => (data[key] = createContentDto[key]),
    );

    const [result] = await this.database.connection(model).insert(data, '*');
    return result;
  }

  async findAll(model: string) {
    return this.database.connection(model).select();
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
