import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { StorageService } from 'src/storage/storage.service';
import { CreateMediaDto } from './dto/create-media.dto';
import { UpdateMediaDto } from './dto/update-media.dto';

@Injectable()
export class MediaService {
  constructor(
    private storageService: StorageService,
    private databaseService: DatabaseService,
  ) {}

  async create(file: Express.Multer.File, createMediaDto: CreateMediaDto) {
    // salvare il file
    // salvare il record
    // inviare la risposta
    const savedFileResponse = await this.storageService.create(file, {
      id: createMediaDto.fileId,
    });

    // TODO: devo salvare il media nella tabella del db del tenant, devo avere la connessione del tenant aperta
    const databaseResponse = await this.databaseService
      .getTenant(1)('media')
      .insert({});
  }

  findAll() {
    return `This action returns all media`;
  }

  findOne(id: number) {
    return `This action returns a #${id} media`;
  }

  update(id: number, updateMediaDto: UpdateMediaDto) {
    return `This action updates a #${id} media`;
  }

  remove(id: number) {
    return `This action removes a #${id} media`;
  }
}
