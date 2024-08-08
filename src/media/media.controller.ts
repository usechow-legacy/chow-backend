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
import { ProjectDecorator, ProjectDecoratorType } from 'src/utils/project.decorator';
import { ProjectGuard } from 'src/projects/guards';

@ApiTags('media')
@ApiSecurity('x-api-key')
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get()
  @UseGuards(ApiKeyGuard, ConnectionGuard, ProjectGuard)
  findAll(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
  ) {
    return this.mediaService.findAll(connection, project);
  }

  @Get(':id')
  @UseGuards(ApiKeyGuard, ConnectionGuard, ProjectGuard)
  findOne(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('id') mediaId: number,
  ) {
    return this.mediaService.findOne(connection, project, +mediaId);
  }

  @Post('/internal')
  @UseGuards(ApiKeyGuard, ConnectionGuard, ProjectGuard, MetricsStorageInternalGuard)
  create_internal(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Body() mediaDto: CreateMediaInternalDto,
  ) {
    return this.mediaService.create_internal(connection, project, mediaDto);
  }

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  @UseGuards(ApiKeyGuard, ConnectionGuard, ProjectGuard, MetricsStorageGuard)
  create(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Body() mediaDto: CreateMediaDto,
    @UploadedFile() file: File,
  ) {
    return this.mediaService.create(connection, project, mediaDto, file);
  }

  @Patch(':id')
  @UseGuards(ApiKeyGuard, ConnectionGuard, ProjectGuard)
  update(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('id') mediaId: number,
    @Body() updateMediaDto: UpdateMediaDto,
  ) {
    return this.mediaService.update(connection, project, +mediaId, updateMediaDto);
  }

  @Delete(':id')
  @UseGuards(ApiKeyGuard, ConnectionGuard, ProjectGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('id') mediaId: number,
  ) {
    return this.mediaService.remove(connection, project, +mediaId);
  }
}
