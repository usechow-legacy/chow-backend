import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService implements OnModuleInit {
  private _transporter;
  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    const options = {
      host: process.env.MAIL_SMTP,
      port: process.env.MAIL_PORT,
      secure: false,
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASSWORD,
      },
    };

    this._transporter = nodemailer.createTransport(options);
  }

  async sendMail(to: string, subject: string, body: string) {
    await this._transporter.sendMail({
      from: '"ChowCMS Support" <support@usechow.com>',
      to,
      subject,
      text: body,
      html: body,
    });
  }
}
