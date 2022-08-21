import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService implements OnModuleInit {
  private _transporter;
  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    const options = {
      host: this.configService.get<string>('mail.smtp'),
      port: this.configService.get<string>('mail.port'),
      secure: false,
      auth: {
        user: this.configService.get<string>('mail.user'),
        pass: this.configService.get<string>('mail.pass'),
      },
    };

    console.log(options);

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
