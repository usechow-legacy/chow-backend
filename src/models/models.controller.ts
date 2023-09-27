import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Headers,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { ModelsService } from './models.service';
import { Model } from './entities';
import {
  CreateFieldDto,
  CreateModelDto,
  UpdateFieldDto,
  UpdateModelDto,
} from './dto';
import { Action } from '../ability/ability.factory';
import { CheckAbilities } from '../ability/abilities.decorator';
import { Project } from '../projects/entities/project.entity';
import { AtGuard } from 'src/auth/guards';
import { ConnectionGuard } from 'src/database/connection.guard';
import { ConnectionDecorator } from 'src/utils/connection.decorator';
import { Knex } from 'knex';

@Controller('models')
export class ModelsController {
  constructor(private readonly modelService: ModelsService) {}

  @Get('field_types')
  findFieldTypes() {
    return this.modelService.findFieldTypes();
  }

  @Get()
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findAll(@ConnectionDecorator() connection: Knex) {
    return this.modelService.findAll(connection);
  }

  @Get(':physicalName')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findOne(
    @ConnectionDecorator() connection: Knex,
    @Param('physicalName') modelPhysicalName: string,
  ) {
    return this.modelService.findOne(connection, modelPhysicalName);
  }

  @Post()
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  create(@ConnectionDecorator() connection: Knex, @Body() dto: CreateModelDto) {
    const model = Model.fromJson(dto as any);

    return this.modelService.create(connection, model);
  }

  /*
    Default request body:
    {
      "logical_name": "Titolo",
      "physical_name": "titolo",
      "description": "Titolo dell'articolo",
      "type_id": 1,
      "required": true,
      "model_id": 1
    }

    Relation (type 6) request body:
    {
      "logical_name": "Autore",
      "physical_name": "autore",
      "description": "Autore dell'articolo",
      "type_id": 6,
      "relation_model_id": 2,
      "required": true,
      "model_id": 1
    }

    'relation_model_id': reference of the target model
  */
  @Post('fields')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  createField(
    @ConnectionDecorator() connection: Knex,
    @Body() dto: CreateFieldDto,
  ) {
    return this.modelService.createField(connection, dto);
  }

  @Patch(':physicalName')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  update(
    @ConnectionDecorator() connection: Knex,
    @Param('physicalName') modelPhysicalName: string,
    @Body() dto: UpdateModelDto,
  ) {
    return this.modelService.update(connection, modelPhysicalName, dto);
  }

  @Patch(':physicalName/fields/:fieldPhysicalName')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  updateField(
    @ConnectionDecorator() connection: Knex,
    @Param('physicalName') modelPhysicalName: string,
    @Param('fieldPhysicalName') fieldPhysicalName: string,
    @Body() dto: UpdateFieldDto,
  ) {
    return this.modelService.updateField(
      connection,
      modelPhysicalName,
      fieldPhysicalName,
      dto,
    );
  }

  @Delete(':physicalName')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  remove(
    @ConnectionDecorator() connection: Knex,
    @Param('physicalName') modelPhysicalName: string,
  ) {
    return this.modelService.remove(connection, modelPhysicalName);
  }

  @Delete(':physicalName/fields/:fieldPhysicalName')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.Delete, subject: Project })
  removeField(
    @ConnectionDecorator() connection: Knex,
    @Param('physicalName') modelPhysicalName: string,
    @Param('fieldPhysicalName') fieldPhysicalName: string,
  ) {
    return this.modelService.removeField(
      connection,
      modelPhysicalName,
      fieldPhysicalName,
    );
  }
}
