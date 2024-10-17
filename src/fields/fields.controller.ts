import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { FieldsService } from './fields.service';
import { CreateFieldDto } from './dto/create-field.dto';
import { UpdateFieldDto } from './dto/update-field.dto';
import { AtGuard } from 'src/auth/guards';
import { ProjectGuard } from 'src/projects/guards';
import { FieldEntity, FieldRaw } from './entities/field.entity';

@Controller(':project/:entity_type/:entity/fields')
export class FieldsController {
  constructor(private readonly fieldsService: FieldsService) {}

  @Post()
  @UseGuards(AtGuard, ProjectGuard)
  async create(@Param('entity') entity: string, @Body() input: CreateFieldDto): Promise<FieldRaw> {
    const field = await this.fieldsService.create(entity, input);

    return FieldEntity.toRaw(field);
  }

  @Get()
  findAll(): Promise<Array<FieldRaw>> {
    return this.fieldsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.fieldsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateFieldDto: UpdateFieldDto) {
    return this.fieldsService.update(+id, updateFieldDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.fieldsService.remove(+id);
  }
}
