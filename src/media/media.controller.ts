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
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Admin } from 'src/admins/entities';
import { AtGuard } from 'src/auth/guards';
import { MediaDto } from 'src/media/dto';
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
