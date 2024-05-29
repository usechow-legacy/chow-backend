import { File, FileInterceptor } from '@nest-lab/fastify-multer';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { ConnectionGuard } from 'src/database/connection.guard';
import { MetricsStorageGuard, MetricsStorageInternalGuard } from 'src/metrics/guards';
import { ApiKeyGuard } from 'src/settings/guards';
import { ConnectionDecorator, ConnectionDecoratorType } from 'src/utils/connection.decorator';
import { CreateMediaDto, CreateMediaInternalDto, UpdateMediaDto } from './dto';
import { MediaService } from './media.service';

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
    @UploadedFile() file: File,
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
