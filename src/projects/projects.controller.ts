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
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { CheckAbilities } from '../ability/abilities.decorator';
import { Action } from '../ability/ability.factory';
import { Project } from './entities/project.entity';
import { ProjectsAuthorizationGuard } from './guards';
import { AdminDecorator } from '../utils/admin.decorator';
import { AtGuard } from 'src/auth/guards';
import { FileInterceptor } from '@nestjs/platform-express';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  @UseInterceptors(FileInterceptor('logo'))
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Create, subject: Project })
  create(
    @UploadedFile() logo: Express.Multer.File,
    @Body() createProjectDto: CreateProjectDto,
    @AdminDecorator('id') adminId: number,
  ) {
    return this.projectsService.create(logo, createProjectDto, adminId);
  }

  @Get()
  @UseGuards(AtGuard)
  findAll(@AdminDecorator('id') adminId: number) {
    return this.projectsService.findAll(adminId);
  }

  @Get(':projectId')
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findOne(@Param('projectId') id: number) {
    return this.projectsService.findOne(+id);
  }

  @Patch(':projectId')
  @UseInterceptors(FileInterceptor('logo'))
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  update(
    @UploadedFile() logo: Express.Multer.File,
    @Param('projectId') id: string,
    @Body() updateProjectDto: UpdateProjectDto,
  ) {
    return this.projectsService.update(+id, updateProjectDto, logo);
  }

  @Delete(':projectId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Delete, subject: Project })
  remove(@Param('projectId') id: string) {
    return this.projectsService.remove(+id);
  }
}
