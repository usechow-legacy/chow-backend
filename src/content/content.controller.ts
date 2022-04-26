import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { ContentService } from './content.service';
import { UpdateContentDto } from './dto/update-content.dto';

@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Post(':model')
  create(@Param('model') model: string, @Body() createContentDto: any) {
    return this.contentService.create(model, createContentDto);
  }

  @Get(':model')
  findAll(@Param('model') model: string) {
    return this.contentService.findAll(model);
  }

  @Get(':model/:id')
  findOne(@Param('model') model: string, @Param('id') id: string) {
    return this.contentService.findOne(model, +id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateContentDto: UpdateContentDto) {
    return this.contentService.update(+id, updateContentDto);
  }

  @Delete(':model/:id')
  remove(@Param('model') model: string, @Param('id') id: string) {
    return this.contentService.remove(model, +id);
  }
}
