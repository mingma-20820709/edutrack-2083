import {
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import twilio from 'twilio';

@Injectable()
export class RecoveryDeliveryService {
  constructor(private readonly configService: ConfigService) {}

  async sendEmailResetLink(email: string, resetUrl: string) {
    const host = this.configService.get<string>('SMTP_HOST');
    if (!host) {
      throw new ServiceUnavailableException('Email recovery is not configured');
    }

    const port = this.configService.get<number>('SMTP_PORT', 587);
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASS');
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: this.configService.get<boolean>('SMTP_SECURE', false),
      auth: user && pass ? { user, pass } : undefined,
    });

    await transport.sendMail({
      from: this.configService.get<string>(
        'SMTP_FROM',
        'EduTrack <no-reply@example.com>',
      ),
      to: email,
      subject: 'Reset your EduTrack password',
      text: `Use this link to reset your EduTrack password. It expires in 15 minutes:\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    });
  }

  async sendSmsResetCode(phoneNumber: string, code: string) {
    const accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID');
    const authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN');
    const from = this.configService.get<string>('TWILIO_FROM_NUMBER');
    if (!accountSid || !authToken || !from) {
      throw new ServiceUnavailableException('SMS recovery is not configured');
    }

    await twilio(accountSid, authToken).messages.create({
      body: `Your EduTrack password reset code is ${code}. It expires in 15 minutes. If you did not request this, ignore this message.`,
      from,
      to: phoneNumber,
    });
  }
}
