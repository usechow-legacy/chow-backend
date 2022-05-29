import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  HttpCode,
} from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { JwtAuthGuard } from '../auth/jwtAuth.guard';
import { CheckAbilities } from 'src/ability/abilities.decorator';
import { Action } from 'src/ability/ability.factory';
import { Project } from './entities/project.entity';
import ProjectsAuthorizationGuard from './projects.authorization.guard';
import { Admin } from 'src/admin/entities/admin.entity';
import { AdminDecorator } from 'src/utils/admin.decorator';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  // TODO: fare decorator per accedere allo user
  @Post()
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Create, subject: Project })
  create(
    @Body() createProjectDto: CreateProjectDto,
    @AdminDecorator() admin: Admin,
  ) {
    createProjectDto.admin_id = admin.id;

    return this.projectsService.create(createProjectDto);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findOne(@Param('id') id: number) {
    return this.projectsService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  update(@Param('id') id: string, @Body() updateProjectDto: UpdateProjectDto) {
    return this.projectsService.update(+id, updateProjectDto);
  }

  @Delete(':id')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Delete, subject: Project })
  remove(@Param('id') id: string) {
    return this.projectsService.remove(+id);
  }
}
