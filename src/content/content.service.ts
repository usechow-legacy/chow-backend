import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { CreateContentDto } from './dto/create-content.dto';
import { UpdateContentDto } from './dto/update-content.dto';

@Injectable()
export class ContentService {
  constructor(private database: DatabaseService) {}

  async create(model: string, createContentDto: any) {
    // Creare la query
    // Eseguire la query
    // Ritornare il risultato
    const keys = Object.keys(createContentDto);

    const columns = keys.join(', ');
    const valuesArray = keys.map((key) => "'" + createContentDto[key] + "'");
    const values = valuesArray.join(', ');

    console.log(columns, values);

    const result = await this.database.pool.query(
      'INSERT INTO "$1" ($2) VALUES ($3)',
      [model, columns, values],
    );

    return result.rows;
  }

  async findAll(model: string) {
    // Implementare validazione
    const data = await this.database.pool.query(`SELECT * FROM ${model}`);

    return data.rows;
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
