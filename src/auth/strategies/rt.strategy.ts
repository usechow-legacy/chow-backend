import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Payload } from '../dto';
import { Admin } from '../../admins/entities';
import { FastifyRequest } from 'fastify';
import { DatabaseService } from 'src/database/database.service';
import constants from '../../constants';
import * as bcrypt from 'bcrypt';

@Injectable()
export class RtStrategy extends PassportStrategy(Strategy, 'jwt-rt') {
  constructor(
    private readonly configService: ConfigService,
    private readonly database: DatabaseService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.get<string>('jwt.rt.secret'),
      ignoreExpiration: false,
      passReqToCallback: true,
    });
  }

  async validate(req: FastifyRequest, payload: Payload): Promise<Admin> {
    const refresh_token = req.headers['authorization'].split(' ')[1];

    const [result] = await this.database
      .connection(constants.database.tables.main.tokens)
      .select('token')
      .where({
        admin_id: payload.sub,
        client_id: payload.client_id,
      });
    if (!result) return null;
    const savedToken: string = result.token;

    let tkMatches;
    try {
      tkMatches = await bcrypt.compare(refresh_token.substring(37), savedToken);
    } catch (error) {
      return null;
    }
    if (!tkMatches) return null;

    const admin = new Admin({
      id: payload.sub,
      email: payload.email,
      client_id: payload.client_id,
    });

    return admin;
  }
}
