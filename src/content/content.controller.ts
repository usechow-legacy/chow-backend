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
import { ContentService } from './content.service';
import { CreateContentDto, UpdateContentDto } from './dto/index';
import { ApiKeyGuard } from 'src/settings/guards';
import { ApiKeyPayloadDecorator } from 'src/utils/api-key-payload.decorator';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { PaginationDecorator } from 'src/utils/pagination.decorator';

@ApiTags('content')
@ApiSecurity('x-api-key')
@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Get('relation/:modelFieldId')
  @UseGuards(ApiKeyGuard)
  findAllByRelationId(
    @ApiKeyPayloadDecorator('project_name') project,
    @Param('modelFieldId') modelFieldId: number,
    @PaginationDecorator() pagination,
  ) {
    return this.contentService.findAllByRelationId(
      project,
      +modelFieldId,
      pagination,
    );
  }

  @Get()
  @UseGuards(ApiKeyGuard)
  findAll(
    @ApiKeyPayloadDecorator('project_name') project,
    @Headers('model') model: number,
    @PaginationDecorator() pagination,
  ) {
    return this.contentService.findAll(project, model, pagination);
  }

  @Get(':contentId')
  @UseGuards(ApiKeyGuard)
  findOne(
    @ApiKeyPayloadDecorator('project_name') project,
    @Headers('model') model: number,
    @Param('contentId') contentId: number,
  ) {
    return this.contentService.findOne(project, model, contentId);
  }

  @Post()
  @UseGuards(ApiKeyGuard)
  create(
    @ApiKeyPayloadDecorator('project_name') project,
    @Headers('model') model: number,
    @Body() createContentDto: CreateContentDto,
  ) {
    return this.contentService.create(project, model, createContentDto);
  }

  @Patch(':contentId')
  @UseGuards(ApiKeyGuard)
  update(
    @ApiKeyPayloadDecorator('project_name') project,
    @Headers('model') model: number,
    @Param('contentId') contentId: number,
    @Body() updateContentDto: UpdateContentDto,
  ) {
    return this.contentService.update(
      project,
      model,
      contentId,
      updateContentDto,
    );
  }

  @Delete(':contentId')
  @UseGuards(ApiKeyGuard)
  remove(
    @ApiKeyPayloadDecorator('project_name') project,
    @Headers('model') model: number,
    @Param('contentId') contentId: number,
  ) {
    return this.contentService.remove(project, model, contentId);
  }
}
