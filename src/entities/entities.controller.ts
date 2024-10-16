import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AtGuard } from 'src/auth/guards';
import { ProjectGuard } from 'src/projects/guards';
import { CreateEntityDto } from './dto/create-entity.dto';
import { UpdateEntityDto } from './dto/update-entity.dto';
import { EntitiesService } from './entities.service';

@Controller(':project/entities/:entity_type')
export class EntitiesController {
  constructor(private readonly entitiesService: EntitiesService) {}

  @Post()
  @UseGuards(AtGuard, ProjectGuard)
  create(@Body() createEntityDto: CreateEntityDto) {
    return this.entitiesService.create(createEntityDto);
  }

  @Get()
  @UseGuards(AtGuard, ProjectGuard)
  findAll() {
    return this.entitiesService.findAll();
  }

  @Get(':name')
  @UseGuards(AtGuard, ProjectGuard)
  findOne(@Param('name') name: string) {
    return this.entitiesService.findOne(name);
  }

  @Patch(':name')
  @UseGuards(AtGuard, ProjectGuard)
  update(@Param('name') name: string, @Body() updateEntityDto: UpdateEntityDto) {
    return this.entitiesService.update(name, updateEntityDto);
  }

  @Delete(':name')
  @UseGuards(AtGuard, ProjectGuard)
  remove(@Param('name') name: string) {
    return this.entitiesService.remove(name);
  }
}
