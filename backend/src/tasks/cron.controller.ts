import { Controller, Get, Headers, UnauthorizedException } from '@nestjs/common';
import { NotificationService } from '../notifications/notification.service';

/**
 * Endpoint pengingat deadline. Di Vercel tidak ada proses yang terus berjalan,
 * jadi @nestjs/schedule tidak bisa dipakai. Endpoint ini dipanggil oleh
 * Vercel Cron (lihat vercel.json) atau layanan cron eksternal (mis. cron-job.org).
 *
 * Vercel otomatis mengirim header "Authorization: Bearer <CRON_SECRET>"
 * bila env CRON_SECRET diisi. Cron eksternal harus mengirim header yang sama.
 */
@Controller('cron')
export class CronController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get('deadline-reminders')
  async deadlineReminders(@Headers('authorization') authorization?: string) {
    const secret = process.env.CRON_SECRET;
    if (!secret || authorization !== `Bearer ${secret}`) {
      throw new UnauthorizedException();
    }

    await this.notificationService.sendDeadlineReminders();
    return { ok: true };
  }
}
