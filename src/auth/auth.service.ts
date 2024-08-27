import {
  ConflictException,
  Injectable,
  UnauthorizedException,
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Admin } from '../admins/entities';
import { DatabaseService } from '../database/database.service';
import { LoginDto, Payload, SignupDto, ResetPasswordDto, ForgotPasswordDto, VerifyEmailDto } from './dto';
import constants from '../constants';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { MailService } from 'src/mail/mail.service';
import { v4 } from 'uuid';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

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

    const [invite] = await this.database.connection('beta_invites').where({
      email: signupDto.email,
      code: signupDto.code,
    });

    if (!invite) {
      return new NotFoundException({
        fields: ['code'],
      });
    }

    // Checks if email is already in use
    const [emailFound] = await this.database.connection(constants.database.tables.main.admins).where({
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
      this.logger.error({ message: 'auth.service, signup', error: error.message, stack: error.stack });
      throw new Error('Error during password hash');
    }

    const verificationCode = v4();

    // Creates new admin user
    try {
      await this.database.connection.transaction(async (trx) => {
        await trx('beta_invites').del().where({
          email: signupDto.email,
          code: signupDto.code,
        });

        await trx(constants.database.tables.main.admins)
          .insert({
            firstname: signupDto.firstname,
            lastname: signupDto.lastname,
            email: signupDto.email,
            hash,
          })
          .returning<Admin>('*');

        await trx(constants.database.tables.main.verification_codes).insert({
          code: verificationCode,
          email: signupDto.email,
          expires_in: new Date(new Date().setMinutes(new Date().getMinutes() + 60)),
        });
      });

      this.sendVerifyEmail(signupDto.email);
    } catch (error) {
      this.logger.error({ message: 'auth.service, signup', error: error.message, stack: error.stack });
      throw new Error('Error during user save');
    }
  }

  async login(loginDto: LoginDto): Promise<{ access_token: string; refresh_token: string }> {
    const { email, password } = loginDto;
    const [admin] = await this.database.connection(constants.database.tables.main.admins).where({ email });

    if (!admin) throw new UnauthorizedException('WRONG_CREDENTIALS');

    if (!admin.verified) throw new UnauthorizedException('ACCOUNT_NOT_VERIFIED');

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

    const client_id = v4();
    const payload: Payload = { sub: admin.id, email: admin.email, client_id };
    const tokens = this.signTokens(payload);
    this.updateRefreshToken(admin.id, tokens.refresh_token, client_id, true);

    return { ...tokens };
  }

  async logout(admin_id: number, client_id: string) {
    await this.database.connection(constants.database.tables.main.tokens).del().where({ admin_id, client_id });
  }

  async sendVerifyEmail(email: string) {
    const [alreadyVerified] = await this.database
      .connection(constants.database.tables.main.admins)
      .select('verified')
      .where({
        email,
      });

    if (!alreadyVerified || alreadyVerified.verified) {
      return;
    }

    const [codeFound] = await this.database.connection(constants.database.tables.main.verification_codes).where({
      email,
    });

    const code = v4();

    if (codeFound) {
      await this.database
        .connection(constants.database.tables.main.verification_codes)
        .update({
          code,
          expires_in: new Date(new Date().setMinutes(new Date().getMinutes() + 60)),
        })
        .where({
          email,
        });
    } else {
      await this.database.connection(constants.database.tables.main.verification_codes).insert({
        code,
        email: email,
        expires_in: new Date(new Date().setMinutes(new Date().getMinutes() + 60)),
      });
    }

    this.mailService.sendTransactional(email, constants.mail.transactional.verifyAccount, {
      code,
      email,
    });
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

    await this.database.connection(constants.database.tables.main.verification_codes).del().where({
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

    const client_id = v4();
    const payload: Payload = { sub: admin.id, email: admin.email, client_id };
    const tokens = this.signTokens(payload);
    this.updateRefreshToken(admin.id, tokens.refresh_token, client_id, true);

    this.mailService.sendTransactional(admin.email, constants.mail.transactional.accountVerified, {});

    return { ...tokens };
  }

  // Renew the access and refresh tokens
  async refresh(admin: Admin) {
    const tokens = this.signTokens({
      sub: admin.id,
      email: admin.email,
      client_id: admin.client_id,
    });
    this.updateRefreshToken(admin.id, tokens.refresh_token, admin.client_id, false);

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

  /**
   *
   * @param id The admin id
   * @param token The refresh token to save into the db
   * @param client_id The unique device id
   * @param insertIfNotFound Allows to insert the new record if it doesn't already exist
   */
  async updateRefreshToken(id: number, token: string, client_id: string, insertIfNotFound: boolean) {
    const hashedToken = await bcrypt.hash(token.substring(37), 12);

    await this.database
      .connection(constants.database.tables.main.tokens)
      .update({
        token: hashedToken,
      })
      .where({
        id,
      });

    const [clientFound] = await this.database.connection(constants.database.tables.main.tokens).where({
      client_id,
      admin_id: id,
    });

    try {
      if (clientFound) {
        await this.database
          .connection(constants.database.tables.main.tokens)
          .update({
            token: hashedToken,
          })
          .where({
            client_id,
            admin_id: id,
          });
      } else if (insertIfNotFound) {
        await this.database.connection(constants.database.tables.main.tokens).insert({
          token: hashedToken,
          admin_id: id,
          client_id,
        });
      } else {
        throw new UnauthorizedException(['invalid client id']);
      }
    } catch (error) {
      throw new InternalServerErrorException();
    }
  }

  async sendResetPasswordEmail(forgotPasswordDto: ForgotPasswordDto) {
    try {
      const { email } = forgotPasswordDto;

      const ts = new Date().getTime().toString(16);
      const otp = (ts + crypto.randomBytes(Math.round((32 - ts.length) / 2)).toString('hex')).substring(0, 32);

      const user = await this.database.connection(constants.database.tables.main.admins).where({ email }).first();

      // If the user does not exist, return early because we don't want to let the user know that the email doesn't exist.
      if (!user) {
        return;
      }

      await this.database.connection(constants.database.tables.main.reset_passwords).delete().where({ email });
      await this.database.connection(constants.database.tables.main.reset_passwords).insert({
        email,
        token: otp,
        expires_in: new Date(new Date().setMinutes(new Date().getMinutes() + 10)),
      });

      this.mailService.sendTransactional(email, constants.mail.transactional.forgotPassword, {
        code: otp,
      });
    } catch (error) {
      this.logger.error({
        context: 'auth.service, sendResetPasswordEmail',
        message: 'Failed to update reset password record',
        data: { message: error.message, stack: error.stack },
      });
      throw new InternalServerErrorException('Failed to update reset password record');
    }
  }

  async assignNewPassword(resetPasswordDto: ResetPasswordDto) {
    try {
      const { password, passwordConfirmation, code } = resetPasswordDto;

      if (password !== passwordConfirmation) {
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

      await this.database.connection(constants.database.tables.main.reset_passwords).del().where({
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

      this.mailService.sendTransactional(selectResult.email, constants.mail.transactional.passwordUpdated, {});
    } catch (error) {
      this.logger.error({
        context: 'auth.service, assignNewPassword',
        message: 'Failed to update password',
        data: { message: error.message, stack: error.stack },
      });
      throw error;
    }
  }
}
