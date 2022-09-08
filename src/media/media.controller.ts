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
import { CheckAbilities } from 'src/ability/abilities.decorator';
import { Action } from 'src/ability/ability.factory';
import { AtGuard } from 'src/auth/guards';
import { CreateMediaDto, MediaDto } from 'src/media/dto';
import { AdminDecorator } from 'src/utils/admin.decorator';
import { Media } from './entities';
import { MediaAuthorizationsGuard } from './guards';
import { MediaService } from './media.service';

@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get(':id')
  @UseGuards(AtGuard, MediaAuthorizationsGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Media })
  findOne(@AdminDecorator() adminId, @Param('id') mediaId: number) {
    return this.mediaService.findOne(adminId, +mediaId);
  }

  // Need to check if admin have access to project
  @Post()
  @UseInterceptors(FileInterceptor('file'))
  @UseGuards(AtGuard)
  create(
    @UploadedFile() file: Express.Multer.File,
    @Body() mediaDto: CreateMediaDto,
  ) {
    return this.mediaService.create(file, mediaDto);
  }

  @Patch(':id')
  @UseGuards(AtGuard, MediaAuthorizationsGuard)
  @CheckAbilities({ action: Action.Update, subject: Media })
  update(
    @AdminDecorator('id') adminId: number,
    @Param('id') mediaId: number,
    @Body() mediaDto: MediaDto,
  ) {
    return this.mediaService.update(adminId, +mediaId, mediaDto.name);
  }

  @Delete(':id')
  @UseGuards(AtGuard, MediaAuthorizationsGuard)
  @CheckAbilities({ action: Action.Delete, subject: Media })
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@AdminDecorator('id') adminId: number, @Param('id') mediaId: number) {
    return this.mediaService.remove(adminId, +mediaId);
  }
}
