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
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MediaDto } from 'src/media/dto';
import { MediaService } from './media.service';

@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get(':id')
  findOne(@Param('id') id) {
    return this.mediaService.findOne(+id);
  }

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  create(
    @UploadedFile() file: Express.Multer.File,
    @Body() mediaDto: MediaDto,
  ) {
    return this.mediaService.create(file, mediaDto);
  }

  @Patch()
  update(@Body() mediaDto: MediaDto) {
    return this.mediaService.update(mediaDto);
  }

  @Delete()
  remove(@Body() mediaDto: MediaDto) {
    return this.mediaService.remove(mediaDto);
  }
}
