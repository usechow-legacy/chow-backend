import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { ModelsService } from './models.service';
import { Model } from './entities';
import {
  CreateFieldDto,
  CreateModelDto,
  UpdateFieldDto,
  UpdateModelDto,
} from './dto';
import { Action } from '../ability/ability.factory';
import { CheckAbilities } from '../ability/abilities.decorator';
import { Project } from '../projects/entities/project.entity';
import { AtGuard } from 'src/auth/guards';
import { ConnectionGuard } from 'src/database/connection.guard';
import {
  ConnectionDecorator,
  ConnectionDecoratorType,
} from 'src/utils/connection.decorator';

@Controller('models')
export class ModelsController {
  constructor(private readonly modelService: ModelsService) {}

  @Get('field_types')
  findFieldTypes() {
    return this.modelService.findFieldTypes();
  }

  @Get()
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findAll(
    @ConnectionDecorator()
    { connection, project }: ConnectionDecoratorType,
  ) {
    return this.modelService.findAll(connection, project);
  }

  @Get(':physicalName')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findOne(
    @Param('physicalName') modelPhysicalName: string,
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
  ) {
    console.log({ project });
    return this.modelService.findOne(connection, project, modelPhysicalName);
  }

  @Post()
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  create(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Body() dto: CreateModelDto,
  ) {
    const model = Model.fromJson(dto as any);

    return this.modelService.create(connection, project, model);
  }

  @Post('fields')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  createField(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Body() dto: CreateFieldDto,
  ) {
    return this.modelService.createField(connection, project, dto);
  }

  @Patch(':physicalName')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  update(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Param('physicalName') modelPhysicalName: string,
    @Body() dto: UpdateModelDto,
  ) {
    return this.modelService.update(
      connection,
      project,
      modelPhysicalName,
      dto,
    );
  }

  @Patch(':physicalName/fields/:fieldPhysicalName')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  updateField(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Param('physicalName') modelPhysicalName: string,
    @Param('fieldPhysicalName') fieldPhysicalName: string,
    @Body() dto: UpdateFieldDto,
  ) {
    return this.modelService.updateField(
      connection,
      project,
      modelPhysicalName,
      fieldPhysicalName,
      dto,
    );
  }

  @Delete(':physicalName')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  remove(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Param('physicalName') modelPhysicalName: string,
  ) {
    return this.modelService.remove(connection, project, modelPhysicalName);
  }

  @Delete(':physicalName/fields/:fieldPhysicalName')
  @UseGuards(AtGuard, ConnectionGuard)
  @CheckAbilities({ action: Action.Delete, subject: Project })
  removeField(
    @ConnectionDecorator() { connection, project }: ConnectionDecoratorType,
    @Param('physicalName') modelPhysicalName: string,
    @Param('fieldPhysicalName') fieldPhysicalName: string,
  ) {
    return this.modelService.removeField(
      connection,
      project,
      modelPhysicalName,
      fieldPhysicalName,
    );
  }
}
