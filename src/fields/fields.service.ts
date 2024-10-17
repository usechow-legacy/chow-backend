import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateFieldDto } from './dto/create-field.dto';
import { UpdateFieldDto } from './dto/update-field.dto';
import { FieldsRepository } from './fields.repository';
import { EntitiesService } from 'src/entities/entities.service';
import { Field } from './entities/field.entity';

@Injectable()
export class FieldsService {
  constructor(
    private readonly repository: FieldsRepository,
    private readonly entities: EntitiesService,
  ) {}

  async create(entityName: string, input: CreateFieldDto): Promise<Field> {
    const entity = await this.entities.findOne(entityName);
    const field = await this.repository.readFieldByName(entity, input.physical_name);
    if (field) {
      throw new ConflictException({
        message: `Field '${field.physicalName}' already exists in model '${entity.physicalName}'`,
      });
    }

    return this.repository.createField(entity, input);
  }

  async findAll(entityName: string): Promise<Array<Field>> {
    const entity = await this.entities.findOne(entityName);

    return this.repository.readFields(entity);
  }

  async findOne(entityName: string, name: string): Promise<Field> {
    const entity = await this.entities.findOne(entityName);
    const field = await this.repository.readFieldByName(entity, name);
    if (!field) {
      throw new NotFoundException({ message: 'Field not found' });
    }

    return field;
  }

  async update(entityName: string, name: string, input: UpdateFieldDto): Promise<Field> {
    const data = Object.fromEntries(Object.entries(input).filter(([_, value]) => value !== null)); // eslint-disable-line @typescript-eslint/no-unused-vars
    if (Object.keys(data).length === 0) {
      throw new BadRequestException({ message: 'Empty update data', input });
    }

    const entity = await this.entities.findOne(entityName);
    const field = await this.repository.updateField(entity, name, input);
    if (!field) {
      throw new NotFoundException({ message: 'Field not found.', entity, input });
    }

    return field;
  }

  async remove(entityName: string, name: string): Promise<Field> {
    const entity = await this.entities.findOne(entityName);
    const field = await this.repository.removeField(entity, name);

    return field;
  }
}
