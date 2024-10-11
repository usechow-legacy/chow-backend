import { BadRequestException, CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import constants from 'src/constants';
import { APIKey } from 'src/settings/entities';
import { Admin } from 'src/admins/entities';
import { Project } from '../entities';

@Injectable()
export class ProjectGuard implements CanActivate {
  constructor(private readonly databaseService: DatabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    let project: Project;

    if (request.user instanceof APIKey) {
      const { project_name } = request.user.payload;

      [project] = await this.databaseService
        .connection(constants.database.tables.main.projects)
        .select('projects.*')
        .where('physical_name', project_name);
    } else if (request.user instanceof Admin) {
      const projectPhysicalName = request.params.project || request.headers.project;

      if (!projectPhysicalName) {
        throw new BadRequestException(['project physical name must be present in the header']);
      }

      const adminId = request.user.id;
      [project] = await this.databaseService
        .connection(constants.database.tables.main.projects)
        .select('projects.*')
        .join(constants.database.tables.main.project_admins, 'project_admins.project_id', 'projects.id')
        .where('project_admins.admin_id', adminId)
        .where('projects.physical_name', projectPhysicalName);
    }

    if (!project) {
      throw new ForbiddenException('project not found');
    }

    if (!project.active) {
      throw new ForbiddenException('project is not active');
    }

    request.project = project;

    return true;
  }
}
