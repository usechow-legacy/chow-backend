import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { Action } from '../ability/ability.factory';
import { Project } from '../projects/entities/project.entity';
import { CheckAbilities } from '../ability/abilities.decorator';
import ProjectsAuthorizationGuard from '../projects/projects.authorization.guard';
import { ContentService } from './content.service';
import { CreateContentDto } from './dto/create-content.dto';
import { UpdateContentDto } from './dto/update-content.dto';
import { AtGuard } from 'src/auth/guard';

@Controller('content/:projectId/:physicalName')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Post()
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  create(
    @Param() params: { projectId: string; physicalName: string },
    @Body() createContentDto: CreateContentDto,
  ) {
    const { projectId, physicalName } = params;

    return this.contentService.create(
      Number.parseInt(projectId),
      physicalName,
      createContentDto,
    );
  }

  @Get()
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findAll(@Param() params: { projectId: string; physicalName: string }) {
    const { projectId, physicalName } = params;

    return this.contentService.findAll(
      Number.parseInt(projectId),
      physicalName,
    );
  }

  @Get(':id')
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findOne(
    @Param() params: { projectId: string; physicalName: string; id: string },
  ) {
    const { projectId, physicalName, id } = params;

    return this.contentService.findOne(
      Number.parseInt(projectId),
      physicalName,
      Number.parseInt(id),
    );
  }

  @Patch(':id')
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  update(
    @Param() params: { projectId: string; physicalName: string; id: string },
    @Body() updateContentDto: UpdateContentDto,
  ) {
    const { projectId, physicalName, id } = params;

    return this.contentService.update(
      Number.parseInt(projectId),
      physicalName,
      Number.parseInt(id),
      updateContentDto,
    );
  }

  @Delete(':id')
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  remove(
    @Param() params: { projectId: string; physicalName: string; id: string },
  ) {
    const { projectId, physicalName, id } = params;

    return this.contentService.remove(
      Number.parseInt(projectId),
      physicalName,
      Number.parseInt(id),
    );
  }
}
