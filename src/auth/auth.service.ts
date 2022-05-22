import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Admin } from 'src/admin/entities/admin.entity';
import { DatabaseService } from 'src/database/database.service';
import { LoginDto } from './dto/login.dto';
import { LoginResponseDto } from './dto/login.response.dto';
import { SignupDto } from './dto/signup.dto';
import SignupResponseDto from './dto/signup.response.dto';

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
    // 1. Validare la richiesta - DONE
    // 2. Criptare la password
    // 3. Inserire il record
    // 4. Generare il token
    // 5. Ritornare il record creato
    let hash = null;

    try {
      hash = await bcrypt.hash(signupDto.password, 12);
    } catch (error) {
      console.log({ error });
      throw new Error('Error during password hash');
    }

    let user: Admin = null;

    try {
      user = await this.database
        .connection('admins')
        .insert({
          firstname: signupDto.firstname,
          lastname: signupDto.lastname,
          username: signupDto.username,
          email: signupDto.email,
          hash,
        })
        .returning<Admin>('*');
    } catch (error) {
      console.log([error]);
      throw new Error('Error during user save');
    }

    const { id, firstname, lastname, email } = user[0];
    const responseData = { id, firstname, lastname, email, token: '' };
    return responseData;
  }

  async login(loginDto: LoginDto): Promise<LoginResponseDto | null> {
    // 1. leggere dati dell'utente
    // 2. verificare che i dati siano corretti
    // 3. generare token
    // 4. inviare la risposta
    const { email, password } = loginDto;
    const found = await this.database.connection('admins').where({ email });

    const admin = found[0];
    if (!admin) {
      throw new NotFoundException();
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

    const payload = { id: admin.id, email: admin.email };
    const token = this.jwtService.sign(payload);

    return { ...admin, token };
  }
}
