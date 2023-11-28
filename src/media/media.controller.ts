import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseInterceptors,
  UploadedFile,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CreateMediaDto, UpdateMediaDto } from './dto/index';
import { MediaService } from './media.service';
import { ApiKeyGuard } from 'src/settings/guards';
import { ConnectionGuard } from 'src/database/connection.guard';
import { ConnectionDecorator } from 'src/utils/connection.decorator';
import { Knex } from 'knex';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';

@ApiTags('media')
@ApiSecurity('x-api-key')
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get()
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  findAll(@ConnectionDecorator() connection: Knex) {
    return this.mediaService.findAll(connection);
  }

  @Get(':id')
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  findOne(
    @ConnectionDecorator() connection: Knex,
    @Param('id') mediaId: number,
  ) {
    return this.mediaService.findOne(connection, +mediaId);
  }

  @Post()
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  @UseInterceptors(FileInterceptor('file'))
  create(
    @ConnectionDecorator() connection: Knex,
    @Body() mediaDto: CreateMediaDto,
  ) {
    return this.mediaService.create(connection, mediaDto);
  }

  @Patch(':id')
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  update(
    @ConnectionDecorator() connection: Knex,
    @Param('id') mediaId: number,
    @Body() updateMediaDto: UpdateMediaDto,
  ) {
    return this.mediaService.update(connection, +mediaId, updateMediaDto);
  }

  @Delete(':id')
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @ConnectionDecorator() connection: Knex,
    @Param('id') mediaId: number,
  ) {
    return this.mediaService.remove(connection, +mediaId);
  }
}
