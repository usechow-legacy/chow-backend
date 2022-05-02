FROM node:18-alpine3.14 as development

WORKDIR /usr/src/app

COPY package*.json ./

RUN --mount=type=secret,id=github_token \
  cat /run/secrets/github_token

RUN npm install

COPY . .

RUN npm run build

FROM node:18-alpine3.14 as production

ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm install --only=prod
RUN npm install pm2 -g

COPY . .

COPY --from=development /usr/src/app/dist ./dist

CMD ["pm2-runtime", "dist/src/main.js"]
