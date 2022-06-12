import { Injectable } from '@nestjs/common';
import { StorageService } from 'src/storage/storage.service';
import { CreateMediaDto } from './dto/create-media.dto';
import { UpdateMediaDto } from './dto/update-media.dto';

@Injectable()
export class MediaService {
  constructor(private storageService: StorageService) {}

  create(file: Express.Multer.File, createMediaDto: CreateMediaDto) {
    this.storageService.create(file, { id: createMediaDto.fileId });
    return 'This action adds a new media';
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
