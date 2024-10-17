import { ConflictException, Injectable } from '@nestjs/common';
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

  findAll() {
    return 'This action returns all fields';
  }

  findOne(id: number) {
    return `This action returns a #${id} field`;
  }

  update(id: number, updateFieldDto: UpdateFieldDto) {
    return `This action updates a #${id} field`;
  }

  remove(id: number) {
    return `This action removes a #${id} field`;
  }
}
