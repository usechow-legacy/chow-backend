import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Payload } from '../dto/payload';
import { Admin } from '../../admins/entities/admin.entity';
import { Request } from 'express';

@Injectable()
export class RtStrategy extends PassportStrategy(Strategy, 'jwt-rt') {
  constructor(private readonly configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.get<string>('jwt.rt.secret'),
      ignoreExpiration: false,
      passReqToCallback: true,
    });
  }

  validate(req: Request, payload: Payload): Admin {
    const refresh_token = req.headers['authorization'].split(' ')[1];
    const admin = new Admin({
      id: payload.sub,
      email: payload.email,
      token: refresh_token,
    });

    return admin;
  }
}
