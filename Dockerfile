# syntax=docker/dockerfile:1

FROM node:18.2.0-alpine3.14 as builder

ENV NODE_ENV=production

WORKDIR /app

COPY ["package.json", "yarn.lock", "./"]

RUN echo $NODE_ENV
RUN yarn install --prod

COPY . .

RUN yarn build

CMD [ "node", "server.js" ]

FROM node:18.2.0-alpine3.14

WORKDIR /app

COPY --from=builder /app/dist ./dist

CMD ["node", "dist/src/main.js"]