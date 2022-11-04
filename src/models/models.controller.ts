import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Headers,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { ModelsService } from './models.service';
import { Model, ModelField } from './entities';
import { CreateFieldDto, CreateModelDto, UpdateModelDto } from './dto';
import { ProjectsAuthorizationGuard } from '../projects/guards';
import { Action } from '../ability/ability.factory';
import { CheckAbilities } from '../ability/abilities.decorator';
import { Project } from '../projects/entities/project.entity';
import { AtGuard } from 'src/auth/guards';
import { AdminDecorator } from 'src/utils/admin.decorator';
import { identity } from 'lodash';

@Controller('models')
export class ModelsController {
  constructor(private readonly modelService: ModelsService) {}

  @Get('field_types')
  findFieldTypes() {
    return this.modelService.findFieldTypes();
  }

  @Post()
  @UseGuards(AtGuard /*, ProjectsAuthorizationGuard*/)
  @CheckAbilities({ action: Action.Update, subject: Project })
  create(
    @AdminDecorator('id') adminId: number,
    @Headers('project') project,
    @Body() dto: CreateModelDto,
  ) {
    const model = Model.fromJson(dto as any);

    return this.modelService.create(+adminId, project, model);
  }

  @Get()
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findAll(@Param() params: { projectId: string }) {
    const { projectId }: { projectId: string } = params;

    return this.modelService.findAll(+projectId);
  }

  @Get(':physicalName')
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findOne(@Param() params) {
    const {
      projectId,
      physicalName,
    }: { projectId: string; physicalName: string } = params;
    return this.modelService.findOne(+projectId, physicalName);
  }

  @Patch(':physicalName')
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  update(
    @Param() params: { projectId: string; physicalName: string },
    @Body() updateModelDto: UpdateModelDto,
  ) {
    const { projectId, physicalName } = params;

    return this.modelService.update(+projectId, physicalName, updateModelDto);
  }

  @Delete(':physicalName')
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  remove(@Param() params: { projectId: string; physicalName: string }) {
    const { projectId, physicalName } = params;

    return this.modelService.remove(+projectId, physicalName);
  }

  @Post(':physicalName/fields')
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Delete, subject: Project })
  craeteField(
    @Param() params: { projectId: string; physicalName: string },
    @Body() createFieldDto: CreateFieldDto,
  ) {
    const { projectId, physicalName } = params;

    return this.modelService.craeteField(
      +projectId,
      physicalName,
      ModelField.fromJson(createFieldDto),
    );
  }

  @Delete(':physicalName/fields/:fieldName')
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Delete, subject: Project })
  removeField(
    @Param()
    params: {
      projectId: string;
      physicalName: string;
      fieldName: string;
    },
  ) {
    const { projectId, physicalName, fieldName } = params;

    return this.modelService.removeField(+projectId, physicalName, fieldName);
  }
}
