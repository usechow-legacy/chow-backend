import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AtGuard } from 'src/auth/guards';
import { ConnectionGuard } from 'src/database/connection.guard';
import { ConnectionDecorator, ConnectionDecoratorType } from 'src/utils/connection.decorator';
import { CheckAbilities } from '../ability/abilities.decorator';
import { Action } from '../ability/ability.factory';
import { Project } from '../projects/entities/project.entity';
import { CreateFieldDto, CreateModelDto, UpdateFieldDto, UpdateModelDto } from './dto';
import { Model } from './entities';
import { ModelsService } from './models.service';
import { ProjectGuard } from 'src/projects/guards/';
import { ProjectDecorator, ProjectDecoratorType } from 'src/utils/project.decorator';

@Controller('models')
export class ModelsController {
  constructor(private readonly modelService: ModelsService) {}

  @Get('field_types')
  findFieldTypes() {
    return this.modelService.findFieldTypes();
  }

  @Get()
  @UseGuards(AtGuard, ConnectionGuard, ProjectGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findAll(
    @ProjectDecorator()
    { project }: ProjectDecoratorType,
  ) {
    return this.modelService.findAll(project);
  }

  @Get(':physicalName')
  @UseGuards(AtGuard, ConnectionGuard, ProjectGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findOne(@Param('physicalName') modelPhysicalName: string, @ProjectDecorator() { project }: ProjectDecoratorType) {
    return this.modelService.findOne(project, modelPhysicalName);
  }

  @Post()
  @UseGuards(AtGuard, ConnectionGuard, ProjectGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  create(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Body() dto: CreateModelDto,
  ) {
    const model = Model.fromCreateModelDto(dto);

    return this.modelService.create(connection, project, model);
  }

  @Post('fields')
  @UseGuards(AtGuard, ProjectGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  createField(@ProjectDecorator() { project }: ProjectDecoratorType, @Body() dto: CreateFieldDto) {
    return this.modelService.createField(project, dto);
  }

  @Patch(':physicalName')
  @UseGuards(AtGuard, ConnectionGuard, ProjectGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  update(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('physicalName') modelPhysicalName: string,
    @Body() dto: UpdateModelDto,
  ) {
    return this.modelService.update(connection, project, modelPhysicalName, dto);
  }

  @Patch(':physicalName/fields/:fieldPhysicalName')
  @UseGuards(AtGuard, ConnectionGuard, ProjectGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  updateField(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('physicalName') modelPhysicalName: string,
    @Param('fieldPhysicalName') fieldPhysicalName: string,
    @Body() dto: UpdateFieldDto,
  ) {
    return this.modelService.updateField(connection, project, modelPhysicalName, fieldPhysicalName, dto);
  }

  @Delete(':physicalName')
  @UseGuards(AtGuard, ConnectionGuard, ProjectGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  remove(
    @ConnectionDecorator() { connection }: ConnectionDecoratorType,
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('physicalName') modelPhysicalName: string,
  ) {
    return this.modelService.remove(connection, project, modelPhysicalName);
  }

  @Delete(':physicalName/fields/:fieldPhysicalName')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AtGuard, ProjectGuard)
  @CheckAbilities({ action: Action.Delete, subject: Project })
  removeField(
    @ProjectDecorator() { project }: ProjectDecoratorType,
    @Param('physicalName') modelPhysicalName: string,
    @Param('fieldPhysicalName') fieldPhysicalName: string,
  ) {
    return this.modelService.removeField(project, modelPhysicalName, fieldPhysicalName);
  }
}
