import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from './email.service';

@Injectable()
export class NotificationService {
  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
  ) {}

  async sendDeadlineReminders(): Promise<void> {
    // Find todos that:
    // 1. Have a due date set
    // 2. Are not yet completed
    // 3. Have not yet had a reminder sent
    // 4. Due date is between now and 25 hours from now (approximately 1 day)

    const now = new Date();
    const tomorrow = new Date(now.getTime() + 25 * 60 * 60 * 1000); // 25 hours ahead

    const upcomingTodos = await this.prisma.todo.findMany({
      where: {
        AND: [
          { isDone: false },
          { emailReminderSent: false },
          { dueDate: { not: null } }, // Explicitly ensure dueDate is not null
          { dueDate: { gte: now, lte: tomorrow } },
        ],
      },
      include: {
        user: {
          select: {
            email: true,
            name: true,
          },
        },
      },
    });

    for (const todo of upcomingTodos) {
      try {
        // dueDate is guaranteed to be non-null due to the where clause above
        await this.emailService.sendDeadlineReminder(
          todo.user.email,
          todo.user.name,
          todo.title,
          todo.dueDate!,
        );

        // Mark the reminder as sent
        await this.prisma.todo.update({
          where: { id: todo.id },
          data: { emailReminderSent: true },
        });
      } catch (error) {
        console.error(
          `Error processing deadline reminder for todo ${todo.id}:`,
          error,
        );
        // Continue processing other todos even if one fails
      }
    }

    if (upcomingTodos.length > 0) {
      console.log(
        `Processed ${upcomingTodos.length} deadline reminders`,
      );
    }
  }
}