import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { UpdateContentDto } from './dto/update-content.dto';

@Injectable()
export class ContentService {
  constructor(private database: DatabaseService) {}

  async create(model: string, createContentDto: any) {
    // Creare la query
    // Eseguire la query
    // Ritornare il risultato
    const keys = Object.keys(createContentDto);

    const values = keys.map((key) => createContentDto[key]);

    // 'INSERT INTO "$1" ($2) VALUES ($3)',
    // [model, columns, values],

    // const result = await this.database.pool.query(sql`
    //   INSERT INTO ${sql.identifier([model])} (${sql.join(keys, sql`, `)})
    //   VALUES ('titolo', 'descrizione')
    // `);

    return null;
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
