import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
  UseInterceptors,
} from '@nestjs/common';
import { CreateMediaDto, CreateMediaInternalDto, UpdateMediaDto } from './dto';
import { MediaService } from './media.service';
import { ApiKeyGuard } from 'src/settings/guards';
import { ConnectionGuard } from 'src/database/connection.guard';
import { ConnectionDecorator, ConnectionDecoratorType } from 'src/utils/connection.decorator';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { FileInterceptor, MemoryStorageFile, UploadedFile } from '@blazity/nest-file-fastify';
import { MetricsStorageGuard, MetricsStorageInternalGuard } from 'src/metrics/guards';

@ApiTags('media')
@ApiSecurity('x-api-key')
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get()
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  findAll(@ConnectionDecorator() { connection, project }: ConnectionDecoratorType) {
    return this.mediaService.findAll(connection, project);
  }

  @Get(':id')
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  findOne(@ConnectionDecorator() { connection, project }: ConnectionDecoratorType, @Param('id') mediaId: number) {
    return this.mediaService.findOne(connection, project, +mediaId);
  }

  @Post('/internal')
  @UseGuards(ApiKeyGuard, ConnectionGuard, MetricsStorageInternalGuard)
  create_internal(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Body() mediaDto: CreateMediaInternalDto,
  ) {
    return this.mediaService.create_internal(connection, project, mediaDto);
  }

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  @UseGuards(ApiKeyGuard, ConnectionGuard, MetricsStorageGuard)
  create(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Body() mediaDto: CreateMediaDto,
    @UploadedFile() file: MemoryStorageFile,
  ) {
    return this.mediaService.create(connection, project, mediaDto, file);
  }

  @Patch(':id')
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  update(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Param('id') mediaId: number,
    @Body() updateMediaDto: UpdateMediaDto,
  ) {
    return this.mediaService.update(connection, project, +mediaId, updateMediaDto);
  }

  @Delete(':id')
  @UseGuards(ApiKeyGuard, ConnectionGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@ConnectionDecorator() { connection, project }: ConnectionDecoratorType, @Param('id') mediaId: number) {
    return this.mediaService.remove(connection, project, +mediaId);
  }
}
