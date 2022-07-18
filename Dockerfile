# syntax=docker/dockerfile:1

FROM node:18.2.0-alpine3.14 as builder

WORKDIR /app

COPY package.json pnpm-lock.yaml ./

RUN wget -q -t3 'https://packages.doppler.com/public/cli/rsa.8004D9FF50437357.key' -O /etc/apk/keys/cli@doppler-8004D9FF50437357.rsa.pub && \
    echo 'https://packages.doppler.com/public/cli/alpine/any-version/main' | tee -a /etc/apk/repositories && \
    apk add doppler

RUN corepack enable && pnpm i --frozen-lockfile

COPY . .

RUN pnpm build

FROM node:18.2.0-alpine3.14

ENV NODE_ENV=production

WORKDIR /app

COPY package.json pnpm-lock.yaml ./

RUN wget -q -t3 'https://packages.doppler.com/public/cli/rsa.8004D9FF50437357.key' -O /etc/apk/keys/cli@doppler-8004D9FF50437357.rsa.pub && \
    echo 'https://packages.doppler.com/public/cli/alpine/any-version/main' | tee -a /etc/apk/repositories && \
    apk add doppler

RUN corepack enable && pnpm i --frozen-lockfile

COPY --from=builder /app/dist ./dist

CMD ["doppler", "run", "--", "node", "dist/src/main.js"]