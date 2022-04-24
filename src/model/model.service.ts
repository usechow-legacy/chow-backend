import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';

@Injectable()
export class ModelService {
  constructor(private database: DatabaseService) {}

  /**
   * 1. Ottenere la connessione al database
   * 2. Creare la query
   * 3. Eseguire la query
   * 4. Restituire lo schema della tabella
   *
   * @param createModelDto DTO
   * @returns created object
   */
  create(createModelDto: CreateModelDto) {
    return createModelDto;
  }

  findAll() {
    return `This action returns all model`;
  }

  findOne(id: number) {
    return `This action returns a #${id} model`;
  }

  update(id: number, updateModelDto: UpdateModelDto) {
    return `This action updates a #${id} model`;
  }

  remove(id: number) {
    return `This action removes a #${id} model`;
  }
}
