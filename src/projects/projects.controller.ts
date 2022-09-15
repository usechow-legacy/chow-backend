import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { CheckAbilities } from '../ability/abilities.decorator';
import { Action } from '../ability/ability.factory';
import { Project } from './entities/project.entity';
import { ProjectsAuthorizationGuard } from './guards';
import { Admin } from '../admins/entities';
import { AdminDecorator } from '../utils/admin.decorator';
import { AtGuard } from 'src/auth/guards';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  // TODO: fare decorator per accedere allo user
  @Post()
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Create, subject: Project })
  create(
    @Body() createProjectDto: CreateProjectDto,
    @AdminDecorator() admin: Admin,
  ) {
    createProjectDto.admin_id = admin.id;

    return this.projectsService.create(createProjectDto);
  }

  @Get()
  //@UseGuards(AtGuard, ProjectsAuthorizationGuard)
  //@CheckAbilities({ action: Action.ReadAll, subject: Project })
  findAll(@AdminDecorator() adminId: number) {
    return this.projectsService.findAll(adminId);
  }

  @Get(':projectId')
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findOne(@Param('projectId') id: number) {
    return this.projectsService.findOne(id);
  }

  @Patch(':projectId')
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  update(
    @Param('projectId') id: string,
    @Body() updateProjectDto: UpdateProjectDto,
  ) {
    return this.projectsService.update(+id, updateProjectDto);
  }

  @Delete(':projectId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Delete, subject: Project })
  remove(@Param('projectId') id: string) {
    return this.projectsService.remove(+id);
  }
}
