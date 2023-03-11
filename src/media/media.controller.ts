import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Headers,
  UseInterceptors,
  UploadedFile,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CheckAbilities } from 'src/ability/abilities.decorator';
import { Action } from 'src/ability/ability.factory';
import { AtGuard } from 'src/auth/guards';
import { CreateMediaDto, UpdateMediaDto } from './dto/index';
import { AdminDecorator } from 'src/utils/admin.decorator';
import { Media } from './entities';
import { MediaAuthorizationsGuard } from './guards';
import { MediaService } from './media.service';

@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get()
  @UseGuards(AtGuard)
  findAll(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
  ) {
    return this.mediaService.findAll(adminId, project);
  }

  @Get(':id')
  @UseGuards(AtGuard)
  findOne(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Param('id') mediaId: number,
  ) {
    return this.mediaService.findOne(adminId, project, +mediaId);
  }

  @Post()
  @UseGuards(AtGuard)
  @UseInterceptors(FileInterceptor('file'))
  create(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() mediaDto: CreateMediaDto,
  ) {
    return this.mediaService.create(adminId, project, file, mediaDto);
  }

  @Patch(':id')
  @UseGuards(AtGuard)
  update(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Param('id') mediaId: number,
    @Body() updateMediaDto: UpdateMediaDto,
  ) {
    return this.mediaService.update(adminId, project, +mediaId, updateMediaDto);
  }

  @Delete(':id')
  @UseGuards(AtGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project: string,
    @Param('id') mediaId: number,
  ) {
    return this.mediaService.remove(adminId, project, +mediaId);
  }
}
