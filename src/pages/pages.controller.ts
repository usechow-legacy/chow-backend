import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { Knex } from 'knex';
import { CheckAbilities } from 'src/ability/abilities.decorator';
import { Action } from 'src/ability/ability.factory';
import { AtGuard } from 'src/auth/guards';
import { ConnectionGuard } from 'src/database/connection.guard';
import { Project } from 'src/projects/entities/project.entity';
import { ProjectGuard } from 'src/projects/guards';
import { ApiKeyGuard } from 'src/settings/guards';
import { ConnectionDecorator } from 'src/utils/connection.decorator';
import { ProjectDecorator, ProjectDecoratorType } from 'src/utils/project.decorator';
import { CreateFieldDto, CreatePageDto, UpdateFieldDto, UpdatePageDto } from './dto';
import { PagesService } from './pages.service';

@ApiTags('pages')
@ApiSecurity('bearer')
@Controller('pages')
export class PagesController {
  constructor(private readonly pageService: PagesService) {}

  @Get()
  @UseGuards(AtGuard, ProjectGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findAll(@ProjectDecorator() { project }: ProjectDecoratorType) {
    return this.pageService.findAll(project.physical_name);
  }

  @Get(':physicalName')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findOne(@ConnectionDecorator() connection: Knex, @Param('physicalName') modelPhysicalName: string) {
    return this.pageService.findOne(connection, modelPhysicalName);
  }

  @Post()
  @UseGuards(AtGuard, ProjectGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  create(@Body() dto: CreatePageDto, @ProjectDecorator() { project }: ProjectDecoratorType) {
    return this.pageService.create(CreatePageDto.toJson(dto), project.physical_name);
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
  createField(@ConnectionDecorator() connection: Knex, @Body() dto: CreateFieldDto) {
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
    return this.pageService.getFieldContent(connection, pagePhysicalName, fieldPhysicalName);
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
    return this.pageService.updateField(connection, modelPhysicalName, fieldPhysicalName, dto);
  }

  @Delete(':physicalName')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  remove(@ConnectionDecorator() connection: Knex, @Param('physicalName') modelPhysicalName: string) {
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
    return this.pageService.removeField(connection, modelPhysicalName, fieldPhysicalName);
  }
}
