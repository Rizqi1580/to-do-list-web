import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { NotificationService } from '../notifications/notification.service';

@Injectable()
export class TaskSchedulerService {
  private readonly logger = new Logger(TaskSchedulerService.name);

  constructor(private notificationService: NotificationService) {}

  @Cron(CronExpression.EVERY_HOUR)
  async handleDeadlineReminders() {
    this.logger.log('Running deadline reminder check...');
    try {
      await this.notificationService.sendDeadlineReminders();
    } catch (error) {
      this.logger.error('Error in deadline reminder task:', error);
    }
  }
}