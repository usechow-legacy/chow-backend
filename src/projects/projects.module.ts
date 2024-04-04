import { Module } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { ProjectsController } from './projects.controller';
import { PaymentsModule } from 'src/payments/payments.module';
import { SettingsModule } from 'src/settings/settings.module';

@Module({
  imports: [PaymentsModule, SettingsModule],
  controllers: [ProjectsController],
  providers: [ProjectsService],
})
export class ProjectsModule {}
