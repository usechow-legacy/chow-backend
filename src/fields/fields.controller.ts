import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { FieldsService } from './fields.service';
import { CreateFieldDto } from './dto/create-field.dto';
import { UpdateFieldDto } from './dto/update-field.dto';
import { AtGuard } from 'src/auth/guards';
import { ProjectGuard } from 'src/projects/guards';
import { FieldEntity, FieldRaw } from './entities/field.entity';

@Controller(':project/entities/:entity_type/:entity/fields')
export class FieldsController {
  constructor(private readonly fieldsService: FieldsService) {}

  @Post()
  @UseGuards(AtGuard, ProjectGuard)
  async create(@Param('entity') entity: string, @Body() input: CreateFieldDto): Promise<FieldRaw> {
    const field = await this.fieldsService.create(entity, input);

    return FieldEntity.toRaw(field);
  }

  @Get()
  @UseGuards(AtGuard, ProjectGuard)
  async findAll(@Param('entity') entity: string): Promise<Array<FieldRaw>> {
    const fields = await this.fieldsService.findAll(entity);

    return fields.map((field) => FieldEntity.toRaw(field));
  }

  @Get(':name')
  @UseGuards(AtGuard, ProjectGuard)
  async findOne(@Param('entity') entity: string, @Param('name') name: string): Promise<FieldRaw> {
    const field = await this.fieldsService.findOne(entity, name);

    return FieldEntity.toRaw(field);
  }

  @Patch(':name')
  @UseGuards(AtGuard, ProjectGuard)
  async update(
    @Param('entity') entity: string,
    @Param('name') name: string,
    @Body() input: UpdateFieldDto,
  ): Promise<FieldRaw> {
    const field = await this.fieldsService.update(entity, name, input);

    return FieldEntity.toRaw(field);
  }

  @Delete(':name')
  @UseGuards(AtGuard, ProjectGuard)
  async remove(@Param('entity') entity: string, @Param('name') name: string): Promise<FieldRaw> {
    const field = await this.fieldsService.remove(entity, name);

    return FieldEntity.toRaw(field);
  }
}
