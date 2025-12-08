import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    // Configuration from environment variables
    const smtpConfig = {
      host: process.env.SMTP_HOST || 'localhost',
      port: parseInt(process.env.SMTP_PORT || '1025'),
      secure: process.env.SMTP_SECURE === 'true',
      auth:
        process.env.SMTP_USER && process.env.SMTP_PASSWORD
          ? {
              user: process.env.SMTP_USER,
              pass: process.env.SMTP_PASSWORD,
            }
          : undefined,
    };

    this.transporter = nodemailer.createTransport(smtpConfig);
  }

  async sendDeadlineReminder(
    userEmail: string,
    userName: string,
    taskTitle: string,
    dueDate: Date,
  ): Promise<void> {
    const formattedDate = new Date(dueDate).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2>Pengingat Deadline Task</h2>
        <p>Halo <strong>${userName}</strong>,</p>
        <p>Kami ingin mengingatkan Anda bahwa task berikut akan jatuh tempo dalam 1 hari:</p>
        
        <div style="background-color: #f5f5f5; padding: 15px; border-left: 4px solid #007bff; margin: 20px 0;">
          <h3 style="margin-top: 0;">${taskTitle}</h3>
          <p><strong>Deadline:</strong> ${formattedDate}</p>
        </div>
        
        <p>Pastikan untuk menyelesaikan task ini sebelum deadline berakhir.</p>
        
        <p>Salam,<br>
        <strong>Task Management System</strong></p>
      </div>
    `;

    const plainTextContent = `
Pengingat Deadline Task

Halo ${userName},

Kami ingin mengingatkan Anda bahwa task berikut akan jatuh tempo dalam 1 hari:

Task: ${taskTitle}
Deadline: ${formattedDate}

Pastikan untuk menyelesaikan task ini sebelum deadline berakhir.

Salam,
    `;

    try {
      await this.transporter.sendMail({
        from: process.env.SMTP_FROM || 'noreply@taskmanagement.local',
        to: userEmail,
        subject: `Pengingat: Task "${taskTitle}" akan jatuh tempo besok`,
        text: plainTextContent,
        html: htmlContent,
      });

      console.log(`Email reminder sent to ${userEmail} for task: ${taskTitle}`);
    } catch (error) {
      console.error(`Failed to send email reminder to ${userEmail}:`, error);
      throw error;
    }
  }
}