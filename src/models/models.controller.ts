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
import Model from './entities/model.entity';
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';
import { JwtAuthGuard } from '../auth/jwtAuth.guard';
import ProjectsAuthorizationGuard from '../projects/projects.authorization.guard';
import { Action } from '../ability/ability.factory';
import { CheckAbilities } from '../ability/abilities.decorator';
import { Project } from '../projects/entities/project.entity';
import { CreateFieldDto } from './dto/create-field.dto';
import ModelField from './entities/modelField.entity';

@Controller('models/:projectId')
export class ModelsController {
  constructor(private readonly modelService: ModelsService) {}

  @Get('fields')
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findFieldTypes() {
    return this.modelService.findFieldTypes();
  }

  @Post()
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  create(@Param() params, @Body() dto: CreateModelDto) {
    const { projectId } = params;
    const model = Model.fromJson(dto as any);

    return this.modelService.create(Number.parseInt(projectId), model);
  }

  @Get()
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findAll(@Param() params: { projectId: string }) {
    const { projectId }: { projectId: string } = params;

    return this.modelService.findAll(Number.parseInt(projectId));
  }

  @Get(':physicalName')
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findOne(@Param() params) {
    const {
      projectId,
      physicalName,
    }: { projectId: string; physicalName: string } = params;
    return this.modelService.findOne(Number.parseInt(projectId), physicalName);
  }

  @Patch(':physicalName')
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  update(
    @Param() params: { projectId: string; physicalName: string },
    @Body() updateModelDto: UpdateModelDto,
  ) {
    const { projectId, physicalName } = params;

    return this.modelService.update(
      Number.parseInt(projectId),
      physicalName,
      updateModelDto,
    );
  }

  @Delete(':physicalName')
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  remove(@Param() params: { projectId: string; physicalName: string }) {
    const { projectId, physicalName } = params;

    return this.modelService.remove(Number.parseInt(projectId), physicalName);
  }

  @Post(':physicalName/fields')
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Delete, subject: Project })
  craeteField(
    @Param() params: { projectId: string; physicalName: string },
    @Body() createFieldDto: CreateFieldDto,
  ) {
    const { projectId, physicalName } = params;

    return this.modelService.craeteField(
      Number.parseInt(projectId),
      physicalName,
      ModelField.fromJson(createFieldDto),
    );
  }

  @Delete(':physicalName/fields/:fieldName')
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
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

    return this.modelService.removeField(
      Number.parseInt(projectId),
      physicalName,
      fieldName,
    );
  }
}
