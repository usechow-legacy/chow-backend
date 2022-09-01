import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { MediaDto } from './dto';

@Injectable()
export class MediaService {
  constructor(private readonly databaseService: DatabaseService) {}

  findOne(id: number) {
    throw new Error('Method not implemented.');
  }

  create(file: Express.Multer.File, mediaDto: MediaDto) {
    throw new Error('Method not implemented.');
  }

  update(mediaDto: MediaDto) {
    throw new Error('Method not implemented.');
  }

  remove(mediaDto: MediaDto) {
    throw new Error('Method not implemented.');
  }
}
