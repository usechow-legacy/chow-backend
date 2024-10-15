import { Inject, Injectable, Scope } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { DatabaseService } from 'src/database/database.service';
import { Project } from 'src/projects/entities';

@Injectable({ scope: Scope.REQUEST })
export class EntitiesRepository {
  constructor(
    @Inject(REQUEST) private request: Request & { project: Project },
    private readonly database: DatabaseService,
    @InjectPinoLogger(EntitiesRepository.name)
    private readonly logger: PinoLogger,
  ) {}

  test() {
    this.logger.info({ project: this.request.project });
    return this.database.connection.from('admins');
  }
}
