import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { DatabaseService } from './database.service';

@Injectable()
export class ConnectionGuard implements CanActivate {
  constructor(private readonly databaseService: DatabaseService) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest();
    const projectPhysicalName = request.headers.project;

    if (!projectPhysicalName) {
      throw new BadRequestException([
        'project physical name must be present in the header',
      ]);
    }

    const connection = this.databaseService.getProjectDb(
      request.headers.project,
      request.user?.id || -1,
    );

    if (!connection) {
      throw new ForbiddenException();
    }
    request.connection = connection;

    return true;
  }
}
