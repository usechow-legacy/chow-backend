import { Injectable, CanActivate, ExecutionContext, InternalServerErrorException } from '@nestjs/common';
import { DatabaseService } from './database.service';

@Injectable()
export class ConnectionGuard implements CanActivate {
  constructor(private readonly databaseService: DatabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const connection = this.databaseService.connection;
    if (!connection) {
      throw new InternalServerErrorException();
    }

    request.knex = connection;

    return true;
  }
}
