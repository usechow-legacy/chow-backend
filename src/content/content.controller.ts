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
import { ConnectionDecorator } from 'src/utils/connection.decorator';
import { Knex } from 'knex';
import { PaginationDecorator } from 'src/utils/pagination.decorator';

@ApiTags('content')
@ApiSecurity('x-api-key')
@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Get('relation/:modelFieldId')
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  findAllByRelationId(
    @ConnectionDecorator() connection: Knex,
    @Param('modelFieldId') modelFieldId: number,
    @PaginationDecorator() pagination,
  ) {
    return this.contentService.findAllByRelationId(
      connection,
      +modelFieldId,
      pagination,
    );
  }

  @Get()
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  findAll(
    @ConnectionDecorator() connection: Knex,
    @Headers('model') model: number,
    @PaginationDecorator() pagination,
  ) {
    return this.contentService.findAll(connection, model, pagination);
  }

  @Get(':contentId')
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  findOne(
    @ConnectionDecorator() connection: Knex,
    @Headers('model') model: number,
    @Param('contentId') contentId: number,
  ) {
    return this.contentService.findOne(connection, model, contentId);
  }

  @Post()
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  create(
    @ConnectionDecorator() connection: Knex,
    @Headers('model') model: number,
    @Body() createContentDto: CreateContentDto,
  ) {
    if (!model) {
      throw new BadRequestException(['model id must be present in the header']);
    }

    return this.contentService.create(connection, model, createContentDto);
  }

  @Patch(':contentId')
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  update(
    @ConnectionDecorator() connection: Knex,
    @Headers('model') model: number,
    @Param('contentId') contentId: number,
    @Body() updateContentDto: UpdateContentDto,
  ) {
    return this.contentService.update(
      connection,
      model,
      contentId,
      updateContentDto,
    );
  }

  @Delete(':contentId')
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  remove(
    @ConnectionDecorator() connection: Knex,
    @Headers('model') model: number,
    @Param('contentId') contentId: number,
  ) {
    return this.contentService.remove(connection, model, contentId);
  }
}
