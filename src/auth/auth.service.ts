import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { Admin } from 'src/admin/entities/admin.entity';
import { DatabaseService } from 'src/database/database.service';
import { LoginDto } from './dto/login.dto';
import { LoginResponseDto } from './dto/login.response.dto';
import { SignupDto } from './dto/signup.dto';
import SignupResponseDto from './dto/signup.response.dto';

@Injectable()
export class AuthService {
  constructor(private database: DatabaseService) {}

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

  login(loginDto: LoginDto): Promise<LoginResponseDto | null> {
    return Promise.resolve({
      ...loginDto,
      id: 1,
      token: 'token',
      firstname: 'Mandeep',
      lastname: 'Singh',
    });
  }
}
