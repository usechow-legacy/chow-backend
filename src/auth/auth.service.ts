import {
  ConflictException,
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Admin } from '../admins/entities/admin.entity';
import { DatabaseService } from '../database/database.service';
import { LoginDto } from './dto/login.dto';
import { Payload } from './dto/payload';
import { SignupDto } from './dto/signup.dto';
import constants from '../constants';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { MailService } from 'src/mail/mail.service';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { SendVerifyEmailDto } from './dto/send-verify-email.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly database: DatabaseService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
  ) {}

  /**
   * Creates a new admin user.
   *
   * @param signupDto User data
   * @returns User added to database
   */
  async signup(signupDto: SignupDto) {
    let hash = null;

    // Checks if email is already in use
    const [emailFound] = await this.database
      .connection(constants.database.tables.main.admins)
      .where({
        email: signupDto.email,
      });

    if (emailFound) {
      throw new ConflictException({
        fields: ['email'],
      });
    }

    // Creates hash of password
    try {
      hash = await bcrypt.hash(signupDto.password, 12);
    } catch (error) {
      throw new Error('Error during password hash');
    }

    // Creates new admin user
    try {
      await this.database
        .connection(constants.database.tables.main.admins)
        .insert({
          firstname: signupDto.firstname,
          lastname: signupDto.lastname,
          email: signupDto.email,
          hash,
        })
        .returning<Admin>('*');
    } catch (error) {
      console.log({ error });
      throw new Error('Error during user save');
    }

    let code = '';
    for (let i = 0; i < 6; i++) code += crypto.randomInt(10);

    await this.database
      .connection(constants.database.tables.main.verification_codes)
      .insert({
        code,
        email: signupDto.email,
        expires_in: new Date(
          new Date().setMinutes(new Date().getMinutes() + 10),
        ),
      });

    const message = `Here's your verification code:<br /><h1>${code}</h1>`;
    this.mailService.sendMail(
      signupDto.email,
      'ChowCMS - Verify your email',
      message,
    );
  }

  async login(
    loginDto: LoginDto,
  ): Promise<{ access_token: string; refresh_token: string }> {
    const { email, password } = loginDto;
    const [admin] = await this.database
      .connection(constants.database.tables.main.admins)
      .where({ email });

    if (!admin) throw new UnauthorizedException('WRONG_CREDENTIALS');

    if (!admin.verified)
      throw new UnauthorizedException('ACCOUNT_NOT_VERIFIED');

    let authenticated = false;

    try {
      authenticated = await bcrypt.compare(password, admin.hash);
      delete admin.hash;
    } catch (error) {
      throw new Error('Auth service - Login');
    }

    if (!authenticated) {
      throw new UnauthorizedException('WRONG_CREDENTIALS');
    }

    const payload: Payload = { sub: admin.id, email: admin.email };
    const tokens = this.signTokens(payload);
    this.updateRefreshToken(admin.id, tokens.refresh_token);

    return tokens;
  }

  async logout(id: number) {
    await this.database
      .connection(constants.database.tables.main.admins)
      .update({ token: '' })
      .where({ id });
  }

  async sendVerifyEmail(sendVerifyEmailDto: SendVerifyEmailDto) {
    const { email } = sendVerifyEmailDto;

    let code = '';
    for (let i = 0; i < 6; i++) code += crypto.randomInt(10);

    const [emailFound] = await this.database
      .connection(constants.database.tables.main.verification_codes)
      .where({
        email,
      });

    try {
      if (emailFound) {
        await this.database
          .connection(constants.database.tables.main.verification_codes)
          .update({
            code,
            expires_in: new Date(
              new Date().setMinutes(new Date().getMinutes() + 10),
            ),
          })
          .where({
            email,
          });
      } else {
        await this.database
          .connection(constants.database.tables.main.verification_codes)
          .insert({
            code,
            email: email,
            expires_in: new Date(
              new Date().setMinutes(new Date().getMinutes() + 10),
            ),
          });
      }
    } catch (error) {
      return;
    }

    const message = `Here's your verification code:<br /><h1>${code}</h1>`;
    this.mailService.sendMail(email, 'ChowCMS - Verify your email', message);
  }

  async verifyEmail(verifyEmailDto: VerifyEmailDto) {
    const [selectResult] = await this.database
      .connection(constants.database.tables.main.verification_codes)
      .select('*')
      .where({
        code: verifyEmailDto.code,
        email: verifyEmailDto.email,
      });

    if (!selectResult) {
      throw new BadRequestException('The code provided is invalid');
    }

    await this.database
      .connection(constants.database.tables.main.verification_codes)
      .del()
      .where({
        code: verifyEmailDto.code,
        email: verifyEmailDto.email,
      });

    if (selectResult.expires_in < new Date()) {
      throw new BadRequestException('The code provided is invalid');
    }

    await this.database
      .connection(constants.database.tables.main.admins)
      .update({
        verified: true,
      })
      .where({
        email: selectResult.email,
      });

    const [admin] = await this.database
      .connection(constants.database.tables.main.admins)
      .select('*')
      .where({ email: selectResult.email });

    const payload: Payload = { sub: admin.id, email: admin.email };
    const tokens = this.signTokens(payload);
    this.updateRefreshToken(admin.id, tokens.refresh_token);

    return tokens;
  }

  // Renew the access and refresh tokens
  async refresh(admin: Admin) {
    const tokens = this.signTokens({ sub: admin.id, email: admin.email });
    this.updateRefreshToken(admin.id, tokens.refresh_token);

    return tokens;
  }

  // Sign the access and refresh tokens
  signTokens(payload: Payload) {
    const access_token = this.jwtService.sign(payload, {
      expiresIn: this.configService.get<number>('jwt.at.expiresIn'),
      secret: this.configService.get<string>('jwt.at.secret'),
    });
    const refresh_token = this.jwtService.sign(payload, {
      expiresIn: this.configService.get<number>('jwt.rt.expiresIn'),
      secret: this.configService.get<string>('jwt.rt.secret'),
    });

    return { access_token, refresh_token };
  }

  async updateRefreshToken(id: number, token: string) {
    const hashedToken = await bcrypt.hash(token.substring(37), 12);

    await this.database
      .connection(constants.database.tables.main.admins)
      .update({
        token: hashedToken,
      })
      .where({
        id,
      });
    return;
  }

  async sendResetPasswordEmail(forgotPasswordDto: ForgotPasswordDto) {
    const { email } = forgotPasswordDto;

    const ts = new Date().getTime().toString(16);
    const otp = (
      ts + crypto.randomBytes(Math.round((32 - ts.length) / 2)).toString('hex')
    ).substring(0, 32);

    const [emailFound] = await this.database
      .connection(constants.database.tables.main.reset_passwords)
      .where({
        email,
      });

    try {
      if (emailFound) {
        await this.database
          .connection(constants.database.tables.main.reset_passwords)
          .update({
            token: otp,
            expires_in: new Date(
              new Date().setMinutes(new Date().getMinutes() + 10),
            ),
          })
          .where({
            email,
          });
      } else {
        await this.database
          .connection(constants.database.tables.main.reset_passwords)
          .insert({
            token: otp,
            email,
            expires_in: new Date(
              new Date().setMinutes(new Date().getMinutes() + 10),
            ),
          });
      }
    } catch (error) {
      // Return without sending the email
      return;
    }

    const message = `Click <a href="https://www.usechow.com/auth/reset-password?code=${otp}">here<a> to reset your password.`;
    this.mailService.sendMail(email, 'ChowCMS - Password reset', message);
  }

  async assignNewPassword(resetPasswordDto: ResetPasswordDto) {
    const { password, passwordConfirmation, code } = resetPasswordDto;

    if (password != passwordConfirmation) {
      throw new BadRequestException('The passwords do not match');
    }

    const [selectResult] = await this.database
      .connection(constants.database.tables.main.reset_passwords)
      .select('*')
      .where({
        token: code,
      });

    if (!selectResult) {
      throw new BadRequestException('The code provided is invalid');
    }

    await this.database
      .connection(constants.database.tables.main.reset_passwords)
      .del()
      .where({
        token: code,
      });

    if (selectResult.expires_in < new Date()) {
      throw new BadRequestException('The code provided is invalid');
    }

    const hash = await bcrypt.hash(resetPasswordDto.password, 10);

    await this.database
      .connection(constants.database.tables.main.admins)
      .update({
        hash,
      })
      .where({
        email: selectResult.email,
      });

    const message = `Password updated successfully! Go <a href="https://www.usechow.com/login">here</a> and log in.`;
    this.mailService.sendMail(
      selectResult.email,
      'ChowCMS - Password updated!',
      message,
    );
  }
}
