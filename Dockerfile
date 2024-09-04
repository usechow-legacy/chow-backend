FROM node:20.11.1-alpine3.18 as builder

ENV NODE_ENV=production
ENV YARN_VERSION=4.1.1
RUN corepack enable && corepack prepare yarn@${YARN_VERSION}

WORKDIR /app

COPY . .
COPY package.json yarn.lock .yarnrc.yml ./
COPY .yarn ./.yarn

RUN yarn install --immutable
RUN yarn build

FROM node:20.11.1-alpine3.18
WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /app/dist ./dist
COPY package.json yarn.lock .yarnrc.yml ./
COPY .yarn ./.yarn
RUN yarn

EXPOSE 8080
CMD ["doppler", "run", "--", "node", "dist/src/main.js"]
