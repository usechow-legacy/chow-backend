import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseInterceptors,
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
import {
  ConnectionDecorator,
  ConnectionDecoratorType,
} from 'src/utils/connection.decorator';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';

@ApiTags('media')
@ApiSecurity('x-api-key')
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get()
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  findAll(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
  ) {
    return this.mediaService.findAll(connection, project);
  }

  @Get(':id')
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  findOne(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Param('id') mediaId: number,
  ) {
    return this.mediaService.findOne(connection, project, +mediaId);
  }

  @Post()
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  @UseInterceptors(FileInterceptor('file'))
  create(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Body() mediaDto: CreateMediaDto,
  ) {
    return this.mediaService.create(connection, project, mediaDto);
  }

  @Patch(':id')
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  update(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Param('id') mediaId: number,
    @Body() updateMediaDto: UpdateMediaDto,
  ) {
    return this.mediaService.update(
      connection,
      project,
      +mediaId,
      updateMediaDto,
    );
  }

  @Delete(':id')
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Param('id') mediaId: number,
  ) {
    return this.mediaService.remove(connection, project, +mediaId);
  }
}
