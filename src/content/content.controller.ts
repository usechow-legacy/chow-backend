import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ConnectionGuard } from 'src/database/connection.guard';
import { MetricsRequestGuard } from 'src/metrics/guards';
import { ProjectGuard } from 'src/projects/guards/';
import { ApiKeyGuard } from 'src/settings/guards';
import { ConnectionDecorator, ConnectionDecoratorType } from 'src/utils/connection.decorator';
import { ContentQueryDecorator } from 'src/utils/content-query.decorator';
import { ProjectDecorator, ProjectDecoratorType } from 'src/utils/project.decorator';
import { ContentService } from './content.service';
import { GetAllContentResponse } from './lib/open-api';

@ApiTags('content')
@ApiHeader({ name: 'x-api-key', description: 'API Key for authentication' })
@ApiForbiddenResponse({ description: 'Forbidden' })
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
  @ApiParam({
    name: 'model',
    description: 'The name of the model',
    required: true,
    type: 'string',
  })
  @ApiOkResponse({ description: 'Content retrieved successfully', isArray: true, type: GetAllContentResponse })
  @ApiNotFoundResponse({ description: 'Model not found' })
  @UseGuards(ApiKeyGuard, ProjectGuard, MetricsRequestGuard)
  findAll(
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('model') model: string,
    @ContentQueryDecorator() { pagination, sorts, filters },
  ) {
    return this.contentService.findAll(project, model, pagination, sorts, filters);
  }

  @Get(':model/:id')
  @ApiParam({
    name: 'model',
    description: 'Name of the model',
    required: true,
    type: 'string',
  })
  @ApiParam({
    name: 'id',
    description: 'ID of the item',
    required: true,
    type: 'number',
  })
  @ApiOkResponse({ description: 'Content retrieved successfully', isArray: false })
  @ApiNotFoundResponse({ description: 'Model or content not found' })
  @UseGuards(ApiKeyGuard, ProjectGuard, MetricsRequestGuard)
  findOne(
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('model') model: string,
    @Param('id') id: number,
  ) {
    return this.contentService.findOne(project, model, id);
  }

  @Post(':model')
  @ApiParam({
    name: 'model',
    description: 'Name of the model',
    required: true,
    type: 'string',
  })
  @ApiCreatedResponse({ description: 'Content created successfully', isArray: false })
  @ApiNotFoundResponse({ description: 'Model not found' })
  @UseGuards(ApiKeyGuard, ProjectGuard, MetricsRequestGuard)
  create(
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('model') model: string,
    @Body() createContentDto: Record<string, unknown>,
  ) {
    if (!model) {
      throw new BadRequestException(['model id must be present in the header']);
    }

    return this.contentService.create(project, model, createContentDto);
  }

  @Patch(':model/:id')
  @ApiParam({
    name: 'model',
    description: 'Name of the model',
    required: true,
    type: 'string',
  })
  @ApiParam({
    name: 'id',
    description: 'ID of the item',
    required: true,
    type: 'number',
  })
  @ApiOkResponse({ description: 'Content updated successfully', isArray: false })
  @ApiNotFoundResponse({ description: 'Model or content not found' })
  @UseGuards(ApiKeyGuard, ConnectionGuard, ProjectGuard, MetricsRequestGuard)
  update(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('model') model: string,
    @Param('id') id: number,
    @Body() updateContentDto: Record<string, unknown>,
  ) {
    return this.contentService.update(connection, project, model, id, updateContentDto);
  }

  @Delete(':model/:contentId')
  @ApiParam({
    name: 'model',
    description: 'Name of the model',
    required: true,
    type: 'string',
  })
  @ApiParam({
    name: 'id',
    description: 'ID of the item',
    required: true,
    type: 'number',
  })
  @ApiOkResponse({ description: 'Content deleted successfully', isArray: false })
  @ApiNotFoundResponse({ description: 'Model or content not found' })
  @UseGuards(ApiKeyGuard, ConnectionGuard, ProjectGuard, MetricsRequestGuard)
  remove(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('model') model: string,
    @Param('id') id: number,
  ) {
    return this.contentService.remove(connection, project, model, id);
  }
}
