import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Knex } from 'knex';
import { AtGuard } from 'src/auth/guards';
import { ConnectionGuard } from 'src/database/connection.guard';
import { ConnectionDecorator } from 'src/utils/connection.decorator';
import { CreateSectionDto } from './dto/index';
import { SectionsService } from './sections.service';

@Controller('sections')
export class SectionsController {
  constructor(private readonly sectionService: SectionsService) {}

  @Get()
  @UseGuards(AtGuard, ConnectionGuard)
  findAll(
    @ConnectionDecorator() connection: Knex,
    @Query() query: { type?: string },
  ) {
    return this.sectionService.findAll(connection, query.type);
  }

  @Post()
  @UseGuards(AtGuard, ConnectionGuard)
  create(
    @ConnectionDecorator() connection: Knex,
    @Body() createSectionDto: CreateSectionDto,
  ) {
    return this.sectionService.create(connection, createSectionDto);
  }

  @Delete(':sectionId')
  @UseGuards(AtGuard, ConnectionGuard)
  remove(
    @ConnectionDecorator() connection: Knex,
    @Param('sectionId') sectionId: number,
  ) {
    return this.sectionService.remove(connection, sectionId);
  }
}
