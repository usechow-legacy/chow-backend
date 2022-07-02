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

  @Post()
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  create(@Param() params, @Body() dto: CreateModelDto) {
    const { projectId } = params;
    const model = new Model({
      physicalName: dto.physical_name,
      logicalName: dto.logical_name,
      description: dto.description,
      fields: dto.fields.map((field) => ({
        physicalName: field.physical_name,
        logicalName: field.logical_name,
        typeId: field.type_id,
      })),
    });

    return this.modelService.create(Number.parseInt(projectId), model);
  }

  @Get()
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findAll(@Param() params: { projectId: string }) {
    const { projectId }: { projectId: string } = params;

    return this.modelService.findAll(Number.parseInt(projectId));
  }

  @Get('/fields')
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findFieldTypes() {
    return this.modelService.findFieldTypes();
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

  @Post('/:physicalName/fields')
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

  @Delete(':physicalName')
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  remove(@Param() params: { projectId: string; physicalName: string }) {
    const { projectId, physicalName } = params;

    return this.modelService.remove(Number.parseInt(projectId), physicalName);
  }
}
