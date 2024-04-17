import { Injectable, InternalServerErrorException } from '@nestjs/common';
import constants from 'src/constants';
import { DatabaseService } from 'src/database/database.service';

@Injectable()
export class NotificationsService {
  constructor(private readonly databaseService: DatabaseService) {}

  async last_notifications() {
    const lastNotifications = await this.databaseService
      .connection(constants.database.tables.main.notifications)
      .orderBy([
        { column: 'created_at', order: 'desc' },
        { column: 'read', order: 'asc' },
      ]);

    return lastNotifications;
  }

  async mark_as_read(user_id: number, notification_id: number) {
    try {
      await this.databaseService
        .connection(constants.database.tables.main.notifications)
        .where({
          user_id,
          id: notification_id,
        })
        .update({
          data: {
            read: true,
          },
        });
    } catch (error) {
      throw new InternalServerErrorException('Couldn\'t mark the notification as read.');
    }
  }

  async mark_all_as_read(user_id: number) {
    try {
      await this.databaseService
        .connection(constants.database.tables.main.notifications)
        .where({
          user_id,
          read: false,
        })
        .update({
          data: {
            read: true,
          },
        });
    } catch (error) {
      throw new InternalServerErrorException('Couldn\'t mark all notifications as read.');
    }
  }
}
