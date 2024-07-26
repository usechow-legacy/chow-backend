import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { ConnectionGuard } from 'src/database/connection.guard';
import { MetricsRequestGuard } from 'src/metrics/guards';
import { ApiKeyGuard } from 'src/settings/guards';
import { ConnectionDecorator, ConnectionDecoratorType } from 'src/utils/connection.decorator';
import { ContentQueryDecorator } from 'src/utils/content-query.decorator';
import { ContentService } from './content.service';
import { CreateContentDto, UpdateContentDto } from './dto/index';
import { ProjectDecorator, ProjectDecoratorType } from 'src/utils/project.decorator';
import { ProjectGuard } from 'src/projects/guards/';

@ApiTags('content')
@ApiSecurity('x-api-key')
@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Get('relation/:fieldPhysicalName')
  @UseGuards(ApiKeyGuard, ProjectGuard, MetricsRequestGuard)
  findAllByRelationId(
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('fieldPhysicalName') fieldPhysicalName: string,
    @ContentQueryDecorator() { pagination, sorts, filters },
  ) {
    return this.contentService.findAllByRelationId(project, fieldPhysicalName, pagination, sorts, filters);
  }

  @Get(':model')
  @UseGuards(ApiKeyGuard, ProjectGuard, MetricsRequestGuard)
  findAll(
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('model') model: string,
    @ContentQueryDecorator() { pagination, sorts, filters },
  ) {
    return this.contentService.findAll(project, model, pagination, sorts, filters);
  }

  @Get(':model/:contentId')
  @UseGuards(ApiKeyGuard, ProjectGuard, MetricsRequestGuard)
  findOne(
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('model') model: string,
    @Param('contentId') contentId: number,
  ) {
    return this.contentService.findOne(project, model, contentId);
  }

  @Post(':model')
  @UseGuards(ApiKeyGuard, ProjectGuard, MetricsRequestGuard)
  create(
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('model') model: string,
    @Body() createContentDto: CreateContentDto,
  ) {
    if (!model) {
      throw new BadRequestException(['model id must be present in the header']);
    }

    return this.contentService.create(project, model, createContentDto);
  }

  @Patch(':model/:contentId')
  @UseGuards(ApiKeyGuard, ConnectionGuard, ProjectGuard, MetricsRequestGuard)
  update(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('model') model: string,
    @Param('contentId') contentId: number,
    @Body() updateContentDto: UpdateContentDto,
  ) {
    return this.contentService.update(connection, project, model, contentId, updateContentDto);
  }

  @Delete(':model/:contentId')
  @UseGuards(ApiKeyGuard, ConnectionGuard, ProjectGuard, MetricsRequestGuard)
  remove(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('model') model: string,
    @Param('contentId') contentId: number,
  ) {
    return this.contentService.remove(connection, project, model, contentId);
  }
}
