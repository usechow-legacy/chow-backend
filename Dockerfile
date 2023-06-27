# syntax=docker/dockerfile:1

FROM node:18.16.1-alpine3.18 as builder

WORKDIR /app

COPY package.json yarn.lock ./
COPY . .

RUN wget -q -t3 'https://packages.doppler.com/public/cli/rsa.8004D9FF50437357.key' -O /etc/apk/keys/cli@doppler-8004D9FF50437357.rsa.pub && \
    echo 'https://packages.doppler.com/public/cli/alpine/any-version/main' | tee -a /etc/apk/repositories && \
    apk add doppler

RUN yarn install --frozen-lockfile

RUN yarn build

FROM node:18.16.1-alpine3.18

ENV NODE_ENV=production

WORKDIR /app

COPY package.json yarn.lock ./

RUN wget -q -t3 'https://packages.doppler.com/public/cli/rsa.8004D9FF50437357.key' -O /etc/apk/keys/cli@doppler-8004D9FF50437357.rsa.pub && \
    echo 'https://packages.doppler.com/public/cli/alpine/any-version/main' | tee -a /etc/apk/repositories && \
    apk add doppler

RUN yarn install --frozen-lockfile

COPY --from=builder /app/dist ./dist

CMD ["doppler", "run", "--", "node", "dist/src/main.js"]