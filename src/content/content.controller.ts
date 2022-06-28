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
import { JwtAuthGuard } from '../auth/jwtAuth.guard';
import ProjectsAuthorizationGuard from '../projects/projects.authorization.guard';
import { ContentService } from './content.service';
import { CreateContentDto } from './dto/create-content.dto';
import { UpdateContentDto } from './dto/update-content.dto';

@Controller('content/:projectId/:physicalName')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Post()
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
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
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findAll(@Param() params: { projectId: string; physicalName: string }) {
    const { projectId, physicalName } = params;

    return this.contentService.findAll(
      Number.parseInt(projectId),
      physicalName,
    );
  }

  @Get(':id')
  findOne(@Param('model') model: string, @Param('id') id: string) {
    return this.contentService.findOne(model, +id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateContentDto: UpdateContentDto) {
    return this.contentService.update(+id, updateContentDto);
  }

  @Delete(':id')
  remove(@Param('model') model: string, @Param('id') id: string) {
    return this.contentService.remove(model, +id);
  }
}
