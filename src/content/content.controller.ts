import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Headers,
  UseGuards,
} from '@nestjs/common';
import { Action } from '../ability/ability.factory';
import { Project } from '../projects/entities/project.entity';
import { CheckAbilities } from '../ability/abilities.decorator';
import { ContentService } from './content.service';
import { AtGuard } from 'src/auth/guards';
import { AdminDecorator } from 'src/utils/admin.decorator';
import { CreateContentDto, UpdateContentDto } from './dto/index';

@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Get()
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findAll(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Headers('model') model: number,
  ) {
    return this.contentService.findAll(adminId, project, model);
  }

  @Get(':contentId')
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findOne(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Headers('model') model: number,
    @Param('contentId') contentId: number,
  ) {
    return this.contentService.findOne(adminId, project, model, contentId);
  }

  @Post()
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  create(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Headers('model') model: number,
    @Body() createContentDto: CreateContentDto,
  ) {
    return this.contentService.create(
      adminId,
      project,
      model,
      createContentDto,
    );
  }

  @Patch(':contentId')
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  update(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Headers('model') model: number,
    @Param('contentId') contentId: number,
    @Body() updateContentDto: UpdateContentDto,
  ) {
    return this.contentService.update(
      adminId,
      project,
      model,
      contentId,
      updateContentDto,
    );
  }

  @Delete(':contentId')
  @UseGuards(AtGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  remove(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Headers('model') model: number,
    @Param('contentId') contentId: number,
  ) {
    return this.contentService.remove(adminId, project, model, contentId);
  }
}
