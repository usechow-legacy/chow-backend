import { ExceptionFilter, Catch, ArgumentsHost, HttpException } from '@nestjs/common';
import { FastifyReply, FastifyRequest } from 'fastify';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(
    @InjectPinoLogger('HTTPExceptionFilter')
    private readonly logger: PinoLogger,
  ) {}

  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<FastifyRequest>();
    const reply = ctx.getResponse<FastifyReply>();
    const data = exception.getResponse();
    const status = exception.getStatus();

    if (typeof data === 'object' && data['message']) {
      delete data['message'];
    }

    this.logger.error(
      {
        timestamp: new Date().toISOString(),
        statusCode: status,
        req: {
          url: request.url,
          method: request.method,
        },
        data,
      },
      `HTTP ${request.method} at ${request.url} with status ${status}: ${exception.message}`,
    );

    reply.status(status).send({
      statusCode: status,
      message: exception.message,
      data: data['response'],
    });
  }
}
