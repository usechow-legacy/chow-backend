import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateEntityDto } from './dto/create-entity.dto';
import { UpdateEntityDto } from './dto/update-entity.dto';
import { EntitiesRepository } from './entities.repository';

@Injectable()
export class EntitiesService {
  constructor(private readonly repository: EntitiesRepository) {}

  async create(input: CreateEntityDto) {
    if (input.section) {
      const section = await this.repository.getSection(input.section);

      if (section) {
        throw new NotFoundException({ message: 'Section not found', input });
      }
    }

    const entity = await this.repository.readEntityByPhysicalName(input.physical_name);
    if (entity) {
      throw new ConflictException({ message: 'Entity already exists', input });
    }

    return this.repository.createTable(input);
  }

  async findAll() {
    return this.repository.readEntities();
  }

  async findOne(id: number) {
    const entity = await this.repository.readEntityById(id);
    if (!entity) {
      throw new NotFoundException({ message: 'Entity not found', id });
    }

    return entity;
  }

  update(id: number, updateEntityDto: UpdateEntityDto) {
    return `This action updates a #${id} entity`;
  }

  remove(id: number) {
    return `This action removes a #${id} entity`;
  }
}
