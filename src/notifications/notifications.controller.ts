import { Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { AtGuard } from 'src/auth/guards';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { Admin } from 'src/admins/entities';
import { AdminDecorator } from 'src/utils/admin.decorator';

@ApiTags('notifications')
@ApiSecurity('bearer')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('last')
  @UseGuards(AtGuard)
  last_notifications() {
    return this.notificationsService.last_notifications();
  }

  @Patch('read/:id')
  @UseGuards(AtGuard)
  mark_as_read(@Param('id') id: number, @AdminDecorator() admin: Admin) {
    return this.notificationsService.mark_as_read(admin.id, id);
  }

  @Patch('read')
  @UseGuards(AtGuard)
  mark_all_as_read(@AdminDecorator() admin: Admin) {
    return this.notificationsService.mark_all_as_read(admin.id);
  }
}
