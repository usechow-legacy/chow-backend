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
    // Implementare validazione
    // const data = await this.database.pool.query(
    //   sql`SELECT * FROM ${sql.identifier([model])}`,
    // );

    return null;
  }

  findOne(id: number) {
    return `This action returns a #${id} content`;
  }

  update(id: number, updateContentDto: UpdateContentDto) {
    return `This action updates a #${id} content`;
  }

  remove(id: number) {
    return `This action removes a #${id} content`;
  }
}
