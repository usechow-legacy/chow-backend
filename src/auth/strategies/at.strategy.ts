import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Payload } from '../dto';
import { Admin } from '../../admins/entities';
import { DatabaseService } from '../../database/database.service';
import constants from '../../constants';

@Injectable()
export class AtStrategy extends PassportStrategy(Strategy, 'jwt-at') {
  constructor(
    private readonly configService: ConfigService,
    private readonly database: DatabaseService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.get<string>('jwt.at.secret'),
    });
  }

  async validate(payload: Payload): Promise<Admin> {
    const [result] = await this.database
      .connection(constants.database.tables.main.admins)
      .where({ id: payload.sub });
    if (!result) return null;
    const admin = new Admin({ ...result, client_id: payload.client_id });

    return admin;
  }
}
