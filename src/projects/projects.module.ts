import { Module } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { ProjectsController } from './projects.controller';
import { PaymentsModule } from 'src/payments/payments.module';
import { SettingsModule } from 'src/settings/settings.module';
import { ProjectsRepository } from './projects.repository';

@Module({
  imports: [PaymentsModule, SettingsModule],
  controllers: [ProjectsController],
  providers: [ProjectsService, ProjectsRepository],
})
export class ProjectsModule {}
