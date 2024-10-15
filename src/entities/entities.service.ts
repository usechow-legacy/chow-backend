import { Injectable } from '@nestjs/common';
import { CreateEntityDto } from './dto/create-entity.dto';
import { UpdateEntityDto } from './dto/update-entity.dto';
import { Project } from 'src/projects/entities';
import { EntitiesRepository } from './entities.repository';

@Injectable()
export class EntitiesService {
  constructor(private readonly repository: EntitiesRepository) {}

  create(project: Project, createEntityDto: CreateEntityDto) {
    return this.repository.test();
  }

  findAll() {
    return 'This action returns all entities';
  }

  findOne(id: number) {
    return `This action returns a #${id} entity`;
  }

  update(id: number, updateEntityDto: UpdateEntityDto) {
    return `This action updates a #${id} entity`;
  }

  remove(id: number) {
    return `This action removes a #${id} entity`;
  }
}
