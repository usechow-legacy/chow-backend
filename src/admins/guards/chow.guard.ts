import { CanActivate, ExecutionContext, Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FastifyRequest } from 'fastify';

@Injectable()
export class ChowGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const request: FastifyRequest = context.switchToHttp().getRequest();
      const apiKey = request.headers['x-api-key'];

      console.log({
        apiKey,
        env: this.configService.get('chowInternalKey'),
        equals: apiKey === this.configService.get('chowInternalKey'),
        check: !apiKey || apiKey !== this.configService.get('chowInternalKey'),
      });

      if (!apiKey || apiKey !== this.configService.get('chowInternalKey')) {
        return false;
      }

      return true;
    } catch (error) {
      throw new InternalServerErrorException();
    }
  }
}
