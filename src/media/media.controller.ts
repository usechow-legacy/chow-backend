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
import { CreateMediaDto, MediaDto } from 'src/media/dto';
import { AdminDecorator } from 'src/utils/admin.decorator';
import { MediaService } from './media.service';

@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get(':id')
  @UseGuards(AtGuard)
  findOne(@AdminDecorator('id') adminId: number, @Param('id') mediaId: number) {
    return this.mediaService.findOne(adminId, +mediaId);
  }

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  create(
    @UploadedFile() file: Express.Multer.File,
    @Body() mediaDto: CreateMediaDto,
  ) {
    return this.mediaService.create(file, mediaDto);
  }

  @Patch(':id')
  @UseGuards(AtGuard)
  update(
    @AdminDecorator('id') adminId: number,
    @Param('id') mediaId: number,
    @Body() mediaDto: MediaDto,
  ) {
    return this.mediaService.update(adminId, +mediaId, mediaDto.name);
  }

  @Delete(':id')
  @UseGuards(AtGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@AdminDecorator('id') adminId: number, @Param('id') mediaId: number) {
    return this.mediaService.remove(adminId, +mediaId);
  }
}
