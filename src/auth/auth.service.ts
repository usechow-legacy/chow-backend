import {
  ConflictException,
  Injectable,
  UnauthorizedException,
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
import constants from '../constants';

@Injectable()
export class AuthService {
  constructor(
    private readonly database: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Creates a new admin user.
   *
   * @param signupDto User data
   * @returns User added to database
   */
  async signup(signupDto: SignupDto): Promise<SignupResponseDto> {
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
    const token = this.jwtService.sign(payload);

    return { ...admin, token };
  }

  async login(loginDto: LoginDto): Promise<LoginResponseDto> {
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
    const token = this.jwtService.sign(payload);

    return { ...admin, token };
  }
}
