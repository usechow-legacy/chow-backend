import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { AtGuard } from 'src/auth/guards';
import { ConnectionGuard } from 'src/database/connection.guard';
import { ConnectionDecorator, ConnectionDecoratorType } from 'src/utils/connection.decorator';
import { CreateSectionDto } from './dto/index';
import { SectionsService } from './sections.service';
import { ProjectDecorator, ProjectDecoratorType } from 'src/utils/project.decorator';
import { ProjectGuard } from 'src/projects/guards';

@Controller('sections')
export class SectionsController {
  constructor(private readonly sectionService: SectionsService) {}

  @Get(':project')
  @UseGuards(AtGuard, ConnectionGuard, ProjectGuard)
  findAll(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Query() query: { type?: string },
  ) {
    return this.sectionService.findAll(connection, project, query.type);
  }

  @Post(':project')
  @UseGuards(AtGuard, ConnectionGuard, ProjectGuard)
  create(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Body() createSectionDto: CreateSectionDto,
  ) {
    return this.sectionService.create(connection, project, createSectionDto);
  }

  @Delete(':project/:sectionId')
  @UseGuards(AtGuard, ConnectionGuard, ProjectGuard)
  remove(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('sectionId') sectionId: number,
  ) {
    return this.sectionService.remove(connection, project, sectionId);
  }
}
