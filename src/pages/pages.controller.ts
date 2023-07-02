import {
  Controller,
  Post,
  UseGuards,
  Headers,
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
import { AdminDecorator } from 'src/utils/admin.decorator';
import { PagesService } from './pages.service';
import {
  CreateFieldDto,
  CreatePageDto,
  UpdateFieldDto,
  UpdatePageDto,
} from './dto';
import { Page } from './entities';
import { ApiKeyGuard } from 'src/settings/guards';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';

@ApiTags('pages')
@ApiSecurity('bearer')
@Controller('pages')
export class PagesController {
  constructor(private readonly pageService: PagesService) {}

  @Get()
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findAll(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
  ) {
    return this.pageService.findAll(adminId, project);
  }

  @Get(':physicalName')
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findOne(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Param('physicalName') modelPhysicalName: string,
  ) {
    return this.pageService.findOne(adminId, project, modelPhysicalName);
  }

  @Post()
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  create(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Body() dto: CreatePageDto,
  ) {
    const model = Page.fromJson(dto as any);

    return this.pageService.create(adminId, project, model);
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
    return this.pageService.createField(adminId, project, dto);
  }

  @Patch(':physicalName')
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  update(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Param('physicalName') modelPhysicalName: string,
    @Body() dto: UpdatePageDto,
  ) {
    return this.pageService.update(adminId, project, modelPhysicalName, dto);
  }

  @ApiSecurity('x-api-key')
  @Get(':physicalName/fields/:fieldPhysicalName')
  @UseGuards(ApiKeyGuard)
  getFieldContent(
    @AdminDecorator('id') admin: number,
    @Headers('project') project: string,
    @Param('physicalName') pagePhysicalName: string,
    @Param('fieldPhysicalName') fieldPhysicalName: string,
  ) {
    return this.pageService.getFieldContent(
      admin,
      project,
      pagePhysicalName,
      fieldPhysicalName,
    );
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
    return this.pageService.updateField(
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
    return this.pageService.remove(adminId, project, modelPhysicalName);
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
    return this.pageService.removeField(
      adminId,
      project,
      modelPhysicalName,
      fieldPhysicalName,
    );
  }
}
