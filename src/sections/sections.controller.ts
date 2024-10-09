import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AtGuard } from 'src/auth/guards';
import { CreateSectionDto } from './dto/index';
import { SectionsService } from './sections.service';
import { UpdateSectionDto } from './dto/update-section.dto';
import { ProjectDecorator, ProjectDecoratorType } from 'src/utils/project.decorator';
import { ProjectGuard } from 'src/projects/guards';

@Controller(':project/sections')
export class SectionsController {
  constructor(private readonly sectionService: SectionsService) {}

  @Get()
  @UseGuards(AtGuard, ProjectGuard)
  findAll(@ProjectDecorator() { project }: ProjectDecoratorType, @Query() query: { type?: string }) {
    return this.sectionService.findAll(project, query.type);
  }

  @Post()
  @UseGuards(AtGuard, ProjectGuard)
  create(@ProjectDecorator() { project }: ProjectDecoratorType, @Body() createSectionDto: CreateSectionDto) {
    return this.sectionService.create(project, createSectionDto);
  }

  @Patch(':id')
  @UseGuards(AtGuard, ProjectGuard)
  update(
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('id') id: number,
    @Body() updateSectionDto: UpdateSectionDto,
  ) {
    return this.sectionService.update(project, id, updateSectionDto);
  }

  @Delete(':id')
  @UseGuards(AtGuard, ProjectGuard)
  remove(@ProjectDecorator() { project }: ProjectDecoratorType, @Param('id') sectionId: number) {
    return this.sectionService.remove(project, sectionId);
  }
}
