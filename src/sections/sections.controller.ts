import { Body, Controller, Headers, Post, UseGuards } from '@nestjs/common';
import { AtGuard } from 'src/auth/guards';
import { AdminDecorator } from 'src/utils/admin.decorator';
import { CreateSectionDto } from './dto/index';
import { SectionsService } from './sections.service';

@Controller('sections')
export class SectionsController {
  constructor(private readonly sectionService: SectionsService) {}

  @Post()
  @UseGuards(AtGuard)
  create(
    @Body() createSectionDto: CreateSectionDto,
    @AdminDecorator('id') adminId: number,
    @Headers('project') project,
  ) {
    return this.sectionService.create(project, createSectionDto, adminId);
  }
}
