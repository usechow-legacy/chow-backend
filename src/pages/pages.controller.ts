import {
  Controller,
  Post,
  UseGuards,
  Get,
  Param,
  Body,
  Patch,
  Delete,
} from '@nestjs/common';
import { CheckAbilities } from 'src/ability/abilities.decorator';
import { Action } from 'src/ability/ability.factory';
import { AtGuard } from 'src/auth/guards';
import { Project } from 'src/projects/entities/project.entity';
import { PagesService } from './pages.service';
import {
  CreateFieldDto,
  CreatePageDto,
  UpdateFieldDto,
  UpdatePageDto,
} from './dto';
import { Page } from './entities';
import { ConnectionGuard } from 'src/database/connection.guard';
import { Knex } from 'knex';
import { ConnectionDecorator } from 'src/utils/connection.decorator';
import { ApiKeyGuard } from 'src/settings/guards';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';

@ApiTags('pages')
@ApiSecurity('bearer')
@Controller('pages')
export class PagesController {
  constructor(private readonly pageService: PagesService) {}

  @Get()
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findAll(@ConnectionDecorator() connection: Knex) {
    return this.pageService.findAll(connection);
  }

  @Get(':physicalName')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findOne(
    @ConnectionDecorator() connection: Knex,
    @Param('physicalName') modelPhysicalName: string,
  ) {
    return this.pageService.findOne(connection, modelPhysicalName);
  }

  @Post()
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  create(@ConnectionDecorator() connection: Knex, @Body() dto: CreatePageDto) {
    const model = Page.fromJson(dto as any);

    return this.pageService.create(connection, model);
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
    return this.pageService.createField(connection, dto);
  }

  @Patch(':physicalName')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  update(
    @ConnectionDecorator() connection: Knex,
    @Param('physicalName') modelPhysicalName: string,
    @Body() dto: UpdatePageDto,
  ) {
    return this.pageService.update(connection, modelPhysicalName, dto);
  }

  @ApiSecurity('x-api-key')
  @Get(':physicalName/fields/:fieldPhysicalName')
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  getFieldContent(
    @ConnectionDecorator() connection: Knex,
    @Param('physicalName') pagePhysicalName: string,
    @Param('fieldPhysicalName') fieldPhysicalName: string,
  ) {
    return this.pageService.getFieldContent(
      connection,
      pagePhysicalName,
      fieldPhysicalName,
    );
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
    return this.pageService.updateField(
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
    return this.pageService.remove(connection, modelPhysicalName);
  }

  @Delete(':physicalName/fields/:fieldPhysicalName')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.Delete, subject: Project })
  removeField(
    @ConnectionDecorator() connection: Knex,
    @Param('physicalName') modelPhysicalName: string,
    @Param('fieldPhysicalName') fieldPhysicalName: string,
  ) {
    return this.pageService.removeField(
      connection,
      modelPhysicalName,
      fieldPhysicalName,
    );
  }
}
