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
  BadRequestException,
} from '@nestjs/common';
import { ContentService } from './content.service';
import { CreateContentDto, UpdateContentDto } from './dto/index';
import { ApiKeyGuard } from 'src/settings/guards';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { ConnectionGuard } from 'src/database/connection.guard';
import { ConnectionDecorator, ConnectionDecoratorType } from 'src/utils/connection.decorator';
import { ContentQueryDecorator } from 'src/utils/content-query.decorator';
import { MetricsRequestGuard } from 'src/metrics/guards';

@ApiTags('content')
@ApiSecurity('x-api-key')
@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Get('relation/:modelFieldId')
  @UseGuards(ApiKeyGuard, ConnectionGuard, MetricsRequestGuard)
  findAllByRelationId(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Param('modelFieldId') modelFieldId: number,
    @ContentQueryDecorator() { pagination, sorts, filters },
  ) {
    return this.contentService.findAllByRelationId(connection, project, +modelFieldId, pagination, sorts, filters);
  }

  @Get()
  @UseGuards(ApiKeyGuard, ConnectionGuard, MetricsRequestGuard)
  findAll(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Headers('model') model: number,
    @ContentQueryDecorator() { pagination, sorts, filters },
  ) {
    return this.contentService.findAll(connection, project, model, pagination, sorts, filters);
  }

  @Get(':contentId')
  @UseGuards(ApiKeyGuard, ConnectionGuard, MetricsRequestGuard)
  findOne(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Headers('model') model: number,
    @Param('contentId') contentId: number,
  ) {
    return this.contentService.findOne(connection, project, model, contentId);
  }

  @Post()
  @UseGuards(ApiKeyGuard, ConnectionGuard, MetricsRequestGuard)
  create(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Headers('model') model: number,
    @Body() createContentDto: CreateContentDto,
  ) {
    if (!model) {
      throw new BadRequestException(['model id must be present in the header']);
    }

    return this.contentService.create(connection, project, model, createContentDto);
  }

  @Patch(':contentId')
  @UseGuards(ApiKeyGuard, ConnectionGuard, MetricsRequestGuard)
  update(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Headers('model') model: number,
    @Param('contentId') contentId: number,
    @Body() updateContentDto: UpdateContentDto,
  ) {
    return this.contentService.update(connection, project, model, contentId, updateContentDto);
  }

  @Delete(':contentId')
  @UseGuards(ApiKeyGuard, ConnectionGuard, MetricsRequestGuard)
  remove(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Headers('model') model: number,
    @Param('contentId') contentId: number,
  ) {
    return this.contentService.remove(connection, project, model, contentId);
  }
}
