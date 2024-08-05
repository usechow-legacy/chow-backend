import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AtGuard } from 'src/auth/guards';
import { ConnectionGuard } from 'src/database/connection.guard';
import { ConnectionDecorator, ConnectionDecoratorType } from 'src/utils/connection.decorator';
import { CreateSectionDto } from './dto/index';
import { SectionsService } from './sections.service';
import { UpdateSectionDto } from './dto/update-section.dto';

@Controller('sections')
export class SectionsController {
  constructor(private readonly sectionService: SectionsService) {}

  @Get()
  @UseGuards(AtGuard, ConnectionGuard)
  findAll(
    @ConnectionDecorator()
    { connection, project }: ConnectionDecoratorType,
    @Query() query: { type?: string },
  ) {
    return this.sectionService.findAll(connection, project, query.type);
  }

  @Post()
  @UseGuards(AtGuard, ConnectionGuard)
  create(
    @ConnectionDecorator()
    { connection, project }: ConnectionDecoratorType,
    @Body() createSectionDto: CreateSectionDto,
  ) {
    return this.sectionService.create(connection, project, createSectionDto);
  }

  @Patch(':id')
  @UseGuards(AtGuard, ConnectionGuard)
  update(
    @ConnectionDecorator()
    { project }: ConnectionDecoratorType,
    @Param('id') id: number,
    @Body() updateSectionDto: UpdateSectionDto,
  ) {
    return this.sectionService.update(project, id, updateSectionDto);
  }

  @Delete(':sectionId')
  @UseGuards(AtGuard, ConnectionGuard)
  remove(
    @ConnectionDecorator()
    { connection, project }: ConnectionDecoratorType,
    @Param('sectionId') sectionId: number,
  ) {
    return this.sectionService.remove(connection, project, sectionId);
  }
}
