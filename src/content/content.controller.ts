import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { ConnectionGuard } from 'src/database/connection.guard';
import { MetricsRequestGuard } from 'src/metrics/guards';
import { ApiKeyGuard } from 'src/settings/guards';
import { ConnectionDecorator, ConnectionDecoratorType } from 'src/utils/connection.decorator';
import { ContentQueryDecorator } from 'src/utils/content-query.decorator';
import { ContentService } from './content.service';
import { CreateContentDto, UpdateContentDto } from './dto/index';

@ApiTags('content')
@ApiSecurity('x-api-key')
@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Get('relation/:modelFieldId')
  @UseGuards(ApiKeyGuard, ConnectionGuard, MetricsRequestGuard)
  findAllByRelationId(
    @ConnectionDecorator() { project }: ConnectionDecoratorType,
    @Param('modelFieldId') modelFieldId: number,
    @ContentQueryDecorator() { pagination, sorts, filters },
  ) {
    return this.contentService.findAllByRelationId(project, +modelFieldId, pagination, sorts, filters);
  }

  @Get(':model')
  @UseGuards(ApiKeyGuard, ConnectionGuard, MetricsRequestGuard)
  findAll(
    @ConnectionDecorator() { project }: ConnectionDecoratorType,
    @Param('model') model: string,
    @ContentQueryDecorator() { pagination, sorts, filters },
  ) {
    return this.contentService.findAll(project, model, pagination, sorts, filters);
  }

  @Get(':model/:contentId')
  @UseGuards(ApiKeyGuard, ConnectionGuard, MetricsRequestGuard)
  findOne(
    @ConnectionDecorator() { project }: ConnectionDecoratorType,
    @Param('model') model: string,
    @Param('contentId') contentId: number,
  ) {
    return this.contentService.findOne(project, model, contentId);
  }

  @Post(':model')
  @UseGuards(ApiKeyGuard, ConnectionGuard, MetricsRequestGuard)
  create(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Param('model') model: string,
    @Body() createContentDto: CreateContentDto,
  ) {
    if (!model) {
      throw new BadRequestException(['model id must be present in the header']);
    }

    return this.contentService.create(connection, project, model, createContentDto);
  }

  @Patch(':model/:contentId')
  @UseGuards(ApiKeyGuard, ConnectionGuard, MetricsRequestGuard)
  update(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Param('model') model: string,
    @Param('contentId') contentId: number,
    @Body() updateContentDto: UpdateContentDto,
  ) {
    return this.contentService.update(connection, project, model, contentId, updateContentDto);
  }

  @Delete(':model/:contentId')
  @UseGuards(ApiKeyGuard, ConnectionGuard, MetricsRequestGuard)
  remove(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Param('model') model: string,
    @Param('contentId') contentId: number,
  ) {
    return this.contentService.remove(connection, project, model, contentId);
  }
}
