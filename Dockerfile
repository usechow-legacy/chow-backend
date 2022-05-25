# syntax=docker/dockerfile:1

FROM node:18.2.0-alpine3.14 as builder


WORKDIR /app

COPY ["package.json", "pnpm-lock.yaml", "./"]

RUN corepack enable && pnpm i

COPY . .

RUN pnpm build

FROM node:18.2.0-alpine3.14

ENV NODE_ENV=production

WORKDIR /app

COPY ["package.json", "pnpm-lock.yaml", "./"]

RUN corepack enable && pnpm i

COPY --from=builder /app/dist ./dist

CMD ["node", "dist/src/main.js"]