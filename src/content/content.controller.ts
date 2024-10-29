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

@ApiTags('content/:entity_type')
@ApiHeader({ name: 'x-api-key', description: 'API Key for authentication' })
@ApiForbiddenResponse({ description: 'Forbidden' })
@Controller('content/:entity_type')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Get('relation/:field')
  @UseGuards(ApiKeyGuard, ProjectGuard, MetricsRequestGuard)
  findAllByRelationId(
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('field') field: string,
    @ContentQueryDecorator() { pagination, sorts, filters },
  ) {
    return this.contentService.findAllByRelationId(project, field, pagination, sorts, filters);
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

  @Get(':entity/:id')
  @UseGuards(ApiKeyGuard, ProjectGuard, MetricsRequestGuard)
  findOne(
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('entity') entity: string,
    @Param('id') id: number,
  ) {
    return this.contentService.findOne(project, entity, id);
  }

  @Post(':entity')
  @UseGuards(ApiKeyGuard, ProjectGuard, MetricsRequestGuard)
  create(
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('entity') entity: string,
    @Body() createContentDto: Record<string, unknown>,
  ) {
    if (!entity) {
      throw new BadRequestException({ message: 'Entity name must me present in params.' });
    }

    return this.contentService.create(project, entity, createContentDto);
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

  @Delete(':model/:id')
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
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('model') model: string,
    @Param('id') id: number,
  ) {
    return this.contentService.remove(project, model, id);
  }
}
