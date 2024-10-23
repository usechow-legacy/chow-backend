import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AtGuard } from 'src/auth/guards';
import { ProjectGuard } from 'src/projects/guards';
import { CreateEntityDto } from './dto/create-entity.dto';
import { UpdateEntityDto } from './dto/update-entity.dto';
import { EntitiesService } from './entities.service';
import { EntityEntity, EntityRaw } from './entities/entity.entity';

@Controller(':project/entities/:entity_type')
export class EntitiesController {
  constructor(private readonly entitiesService: EntitiesService) {}

  @Post()
  @UseGuards(AtGuard, ProjectGuard)
  async create(@Body() createEntityDto: CreateEntityDto): Promise<EntityRaw> {
    const entity = await this.entitiesService.create(createEntityDto);

    return EntityEntity.toRaw(entity);
  }

  @Get()
  @UseGuards(AtGuard, ProjectGuard)
  async findAll(): Promise<Array<EntityRaw>> {
    const entities = await this.entitiesService.findAll();

    return entities.map((entity) => {
      const raw = EntityEntity.toRaw(entity);
      delete raw.fields;

      return raw;
    });
  }

  @Get(':name')
  @UseGuards(AtGuard, ProjectGuard)
  async findOne(@Param('name') name: string) {
    const entity = await this.entitiesService.findOne(name);
    return EntityEntity.toRaw(entity);
  }

  @Patch(':name')
  @UseGuards(AtGuard, ProjectGuard)
  async update(@Param('name') name: string, @Body() updateEntityDto: UpdateEntityDto): Promise<EntityRaw> {
    const entity = await this.entitiesService.update(name, updateEntityDto);

    return EntityEntity.toRaw(entity);
  }

  @Delete(':name')
  @UseGuards(AtGuard, ProjectGuard)
  async remove(@Param('name') name: string): Promise<EntityRaw> {
    const entity = await this.entitiesService.remove(name);

    return EntityEntity.toRaw(entity);
  }
}
