import {
  CanActivate,
  ExecutionContext,
  Inject,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import constants from 'src/constants';
import { DatabaseService } from 'src/database/database.service';
import { APIKey } from '../entities';
import { JsonWebTokenError, JwtService, TokenExpiredError } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Admin } from 'src/admins/entities';

export class ApiKeyGuard implements CanActivate {
  constructor(
    @Inject(JwtService)
    private readonly jwtService: JwtService,
    @Inject(ConfigService)
    private readonly configService: ConfigService,
    @Inject(DatabaseService)
    private readonly databaseService: DatabaseService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: FastifyRequest = context.switchToHttp().getRequest();

    const authorization = request.headers.authorization;
    if (authorization) {
      const token = authorization.replace('Bearer ', '');

      try {
        const payload = this.jwtService.verify(token, {
          secret: this.configService.get('jwt.at.secret'),
        });

        const [result] = await this.databaseService
          .connection(constants.database.tables.main.admins)
          .where({ id: payload.sub });
        if (!result) return null;
        const admin = new Admin({ ...result, client_id: payload.client_id });

        (request as FastifyRequest & { user: Admin }).user = admin;

        return true;
      } catch (error) {
        if (error instanceof TokenExpiredError || error instanceof JsonWebTokenError) {
          throw new UnauthorizedException({ message: 'Invalid authorization token' });
        }

        throw new InternalServerErrorException({
          message: 'Error verifing jwt token',
          input: { authorization },
        });
      }
    }

    const api_key = request.headers['x-api-key'];

    if (!api_key) throw new UnauthorizedException('missing x-api-key header');

    const [apikeyFound] = await this.databaseService
      .connection(constants.database.tables.main.api_keys)
      .select('*')
      .where({
        api_key,
      });
    if (!apikeyFound) throw new UnauthorizedException('invalid api key');

    (request as FastifyRequest & { user: APIKey }).user = APIKey.decode(String(api_key));

    return true;
  }
}
