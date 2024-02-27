import pino, { type Logger } from 'pino';
import type { LokiOptions } from 'pino-loki';

export const transport = pino.transport<LokiOptions>({
  target: 'pino-loki',
  options: {
    batching: true,
    interval: 5,

    host: 'https://loki.loki-stack.svc.cluster.local:3100',
  },
});
let logger: Logger;

if (process.env.NODE_ENV !== 'development') {
  logger = pino(transport);
} else {
  logger = pino();
}

export default logger;
