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
import { AtGuard } from 'src/auth/guards';
import { CreateMediaDto, UpdateMediaDto } from './dto/index';
import { MediaService } from './media.service';
import { ApiKeyGuard } from 'src/settings/guards';
import { ApiKeyPayloadDecorator } from 'src/utils/api-key-payload.decorator';

@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get()
  @UseGuards(ApiKeyGuard)
  findAll(@ApiKeyPayloadDecorator('project_name') project) {
    return this.mediaService.findAll(project);
  }

  @Get(':id')
  @UseGuards(ApiKeyGuard)
  findOne(
    @ApiKeyPayloadDecorator('project_name') project,
    @Param('id') mediaId: number,
  ) {
    return this.mediaService.findOne(project, +mediaId);
  }

  @Post()
  @UseGuards(ApiKeyGuard)
  @UseInterceptors(FileInterceptor('file'))
  create(
    @ApiKeyPayloadDecorator('project_name') project,
    @UploadedFile() file: Express.Multer.File,
    @Body() mediaDto: CreateMediaDto,
  ) {
    return this.mediaService.create(project, file, mediaDto);
  }

  @Patch(':id')
  @UseGuards(AtGuard)
  update(
    @ApiKeyPayloadDecorator('project_name') project,
    @Param('id') mediaId: number,
    @Body() updateMediaDto: UpdateMediaDto,
  ) {
    return this.mediaService.update(project, +mediaId, updateMediaDto);
  }

  @Delete(':id')
  @UseGuards(AtGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @ApiKeyPayloadDecorator('project_name') project,
    @Param('id') mediaId: number,
  ) {
    return this.mediaService.remove(project, +mediaId);
  }
}
