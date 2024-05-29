import { File, FileInterceptor } from '@nest-lab/fastify-multer';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { Admin } from 'src/admins/entities';
import { AtGuard } from 'src/auth/guards';
import { CheckAbilities } from '../ability/abilities.decorator';
import { Action } from '../ability/ability.factory';
import { AdminDecorator } from '../utils/admin.decorator';
import { AcceptInviteDto, CreateProjectDto, InviteDto, UpdateProjectDto } from './dto/index';
import { Project } from './entities/project.entity';
import { ProjectsAuthorizationGuard } from './guards';
import { ProjectsService } from './projects.service';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post('accept-invite')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AtGuard)
  acceptInvite(@Body() acceptInviteDto: AcceptInviteDto, @AdminDecorator() admin: Admin) {
    return this.projectsService.acceptInvite(acceptInviteDto, admin);
  }

  @Post(':projectPhysicalName/invite')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  invite(
    @Param('projectPhysicalName') projectPhysicalName: string,
    @Body() inviteDto: InviteDto,
    @AdminDecorator() admin: Admin,
  ) {
    return this.projectsService.invite(projectPhysicalName, inviteDto, admin);
  }

  @Post()
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Create, subject: Project })
  create(
    @Body() createProjectDto: CreateProjectDto,
    @AdminDecorator('id') adminId: number,
    @AdminDecorator() admin: Admin,
  ) {
    return this.projectsService.create(createProjectDto, admin);
  }

  @Post('activate')
  @UseGuards(AtGuard)
  activate(@Body('session_id') sessionId: string) {
    return this.projectsService.activateProject(sessionId);
  }

  @Get()
  @UseGuards(AtGuard)
  findAll(@AdminDecorator('id') adminId: number) {
    return this.projectsService.findAll(adminId);
  }

  @Get(':projectPhysicalName')
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  findOne(@Param('projectPhysicalName') projectPhysicalName: string) {
    return this.projectsService.findOne(projectPhysicalName);
  }

  @Patch(':projectPhysicalName')
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  update(@Param('projectPhysicalName') projectPhysicalName: string, @Body() updateProjectDto: UpdateProjectDto) {
    return this.projectsService.update(projectPhysicalName, updateProjectDto);
  }

  @Patch(':projectPhysicalName/logo')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseInterceptors(FileInterceptor('file'))
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Update, subject: Project })
  @UseInterceptors(FileInterceptor('file'))
  updateLogo(@Param('projectPhysicalName') projectPhysicalName: string, @UploadedFile() file: File) {
    return this.projectsService.updateLogo(projectPhysicalName, file);
  }

  @Delete(':projectPhysicalName')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.Delete, subject: Project })
  remove(@Param('projectPhysicalName') projectPhysicalName: string) {
    return this.projectsService.remove(projectPhysicalName);
  }

  @Get(':projectPhysicalName/admins')
  @UseGuards(AtGuard, ProjectsAuthorizationGuard)
  @CheckAbilities({ action: Action.ReadOne, subject: Project })
  getAdmins(@Param('projectPhysicalName') projectPhysicalName: string) {
    return this.projectsService.findAdmins(projectPhysicalName);
  }
}
