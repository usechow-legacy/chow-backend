import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import constants from 'src/constants';
import { APIKey } from 'src/settings/entities/api-key.entity';
import { DatabaseService } from './database.service';

@Injectable()
export class ConnectionGuard implements CanActivate {
  constructor(private readonly databaseService: DatabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const projectPhysicalName = request.headers.project;

    if (!projectPhysicalName) {
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);
    }

    let project;

    if (request.user instanceof APIKey) {
      [project] = await this.databaseService
        .connection(constants.database.tables.main.projects)
        .select('projects.*')
        .where('physical_name', projectPhysicalName);
    } else if (request.user.id) {
      const adminId = request.user.id;
      [project] = await this.databaseService
        .connection(constants.database.tables.main.projects)
        .select('projects.*')
        .join(
          constants.database.tables.main.project_admins,
          'project_admins.project_id',
          'projects.id',
        )
        .where('project_admins.admin_id', adminId)
        .where('projects.physical_name', projectPhysicalName);
    }

    if (!project) {
      throw new ForbiddenException();
    }

    const connection = this.databaseService.getTenant(project.id);

    if (!connection) {
      throw new InternalServerErrorException();
    }

    request.connection = connection;

    return true;
  }
}
