import {
  ConflictException,
  Injectable,
  PayloadTooLargeException,
  UnauthorizedException,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Admin } from '../admins/entities/admin.entity';
import { DatabaseService } from '../database/database.service';
import { LoginDto } from './dto/login.dto';
import { LoginResponseDto } from './dto/login.response.dto';
import { Payload } from './dto/payload';
import { SignupDto } from './dto/signup.dto';
import SignupResponseDto from './dto/signup.response.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import constants from '../constants';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { throwError } from 'rxjs';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly database: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Creates a new admin user.
   *
   * @param signupDto User data
   * @returns User added to database
   */
  async signup(
    signupDto: SignupDto,
  ): Promise<{ access_token: string; refresh_token: string }> {
    let hash = null;

    // Checks if email is already in use
    const emailFound = await this.database.connection('admins').where({
      email: signupDto.email,
    });

    // Checks if username is already in use
    const usernameFound = await this.database.connection('admins').where({
      username: signupDto.username,
    });

    if (emailFound.length > 0 || usernameFound.length > 0) {
      throw new ConflictException({
        fields: [
          emailFound.length > 0 && 'email',
          usernameFound.length > 0 && 'username',
        ],
      });
    }

    // Creates hash of password
    try {
      hash = await bcrypt.hash(signupDto.password, 12);
    } catch (error) {
      throw new Error('Error during password hash');
    }

    // Creates new admin user
    let user: Admin = null;
    try {
      user = await this.database
        .connection(constants.database.tables.main.admins)
        .insert({
          firstname: signupDto.firstname,
          lastname: signupDto.lastname,
          username: signupDto.username,
          email: signupDto.email,
          hash,
        })
        .returning<Admin>('*');
    } catch (error) {
      console.log({ error });
      throw new Error('Error during user save');
    }

    const admin = user[0];
    delete admin.hash;

    const payload: Payload = { sub: admin.id, email: admin.email };
    const tokens = this.signTokens(payload);
    this.updateRefreshToken(admin.id, tokens.refresh_token);

    return tokens;
  }

  async login(
    loginDto: LoginDto,
  ): Promise<{ access_token: string; refresh_token: string }> {
    const { email, password } = loginDto;
    const found = await this.database
      .connection(constants.database.tables.main.admins)
      .where({ email });

    const admin = found[0];
    if (!admin) {
      throw new UnauthorizedException();
    }
    let authenticated = false;

    try {
      authenticated = await bcrypt.compare(password, admin.hash);
      delete admin.hash;
    } catch (error) {
      throw new Error('Auth service - Login');
    }

    if (!authenticated) {
      throw new UnauthorizedException();
    }

    const payload: Payload = { sub: admin.id, email: admin.email };
    const tokens = this.signTokens(payload);
    this.updateRefreshToken(admin.id, tokens.refresh_token);

    return tokens;
  }

  // Renew the access and refresh tokens
  async refresh(admin: Admin) {
    const result = await this.database
      .connection(constants.database.tables.main.admins)
      .select('token')
      .where({
        id: admin.id,
      });
    const savedToken: string = result[0].token;

    let tkMatches;
    try {
      tkMatches = await bcrypt.compare(admin.token.substring(37), savedToken);
    } catch (error) {
      throw new Error('Auth service - Login');
    }
    if (!tkMatches) throw new UnauthorizedException('Invalid token!');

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

    const otp = crypto.randomBytes(16).toString('hex');

    const options = {
      host: process.env.MAIL_SMTP,
      port: process.env.MAIL_PORT,
      secure: false,
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASSWORD,
      },
    };

    let transporter = nodemailer.createTransport(options);

    // verify connection configuration
    transporter.verify((error) => {
      if (error) {
        throw new InternalServerErrorException(
          'Connection to SMTP Mail server failed',
        );
      }
    });

    const message = {
      from: 'support@usechow.com',
      to: email,
      subject: 'ChowCMS - Reset your password!',
      text: `Click the following link to confirm your email: http://localhost:8080/v1/auth/reset-password?code=${otp}`,
      html: `Click <a href="http://localhost:8080/v1/auth/reset-password?code=${otp}">here<a> to confirm your email."`,
    };

    const info = await transporter.sendMail(message);

    await this.database
      .connection(constants.database.tables.main.reset_passwords)
      .insert({
        token: otp,
        email,
        expires_in: new Date(
          new Date().setMinutes(new Date().getMinutes() + 10),
        ),
      });

    return;
  }

  async assignNewPassword(resetPasswordDto: ResetPasswordDto) {
    const { password, passwordConfirmation, code } = resetPasswordDto;

    if (password != passwordConfirmation) {
      throw new BadRequestException();
    }

    const countResult = await this.database
      .connection(constants.database.tables.main.reset_passwords)
      .select()
      .count()
      .where({
        token: code,
      });

    const countNum = +countResult[0].count;

    if (countNum == 0) {
      throw new BadRequestException('The code provided is invalid');
    }

    console.log('count num: ' + countNum);

    if (countNum > 1) {
      throw new InternalServerErrorException(
        'The code is not unique in the database',
      );
    }

    const emailSelectionResult = await this.database
      .connection(constants.database.tables.main.reset_passwords)
      .select('email')
      .where({
        token: code,
      })
      .where('expires_in', '>', new Date());

    console.log('Lenght query email: ' + emailSelectionResult.length);

    return;
  }
}
