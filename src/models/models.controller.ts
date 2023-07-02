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
import { AdminDecorator } from 'src/utils/admin.decorator';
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
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findOne(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Param('physicalName') modelPhysicalName: string,
  ) {
    return this.modelService.findOne(adminId, project, modelPhysicalName);
  }

  @Post()
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  create(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Body() dto: CreateModelDto,
  ) {
    const model = Model.fromJson(dto as any);

    return this.modelService.create(adminId, project, model);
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
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  createField(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Body() dto: CreateFieldDto,
  ) {
    return this.modelService.createField(adminId, project, dto);
  }

  @Patch(':physicalName')
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  update(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Param('physicalName') modelPhysicalName: string,
    @Body() dto: UpdateModelDto,
  ) {
    return this.modelService.update(adminId, project, modelPhysicalName, dto);
  }

  @Patch(':physicalName/fields/:fieldPhysicalName')
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  updateField(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Param('physicalName') modelPhysicalName: string,
    @Param('fieldPhysicalName') fieldPhysicalName: string,
    @Body() dto: UpdateFieldDto,
  ) {
    return this.modelService.updateField(
      adminId,
      project,
      modelPhysicalName,
      fieldPhysicalName,
      dto,
    );
  }

  @Delete(':physicalName')
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  remove(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Param('physicalName') modelPhysicalName: string,
  ) {
    return this.modelService.remove(adminId, project, modelPhysicalName);
  }

  @Delete(':physicalName/fields/:fieldPhysicalName')
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.Delete, subject: Project })
  removeField(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Param('physicalName') modelPhysicalName: string,
    @Param('fieldPhysicalName') fieldPhysicalName: string,
  ) {
    return this.modelService.removeField(
      adminId,
      project,
      modelPhysicalName,
      fieldPhysicalName,
    );
  }
}
