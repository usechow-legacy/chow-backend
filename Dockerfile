FROM node:18-alpine3.14 as development

WORKDIR /usr/src/app

COPY package.json ./
COPY yarn.lock ./

RUN yarn --frozen-lockfile

COPY . .

RUN yarn build

FROM node:18-alpine3.14 as production

ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

ARG PGDATABASE
ENV PGDATABASE=${PGDATABASE}

ARG PGHOST
ENV PGHOST=${PGHOST}

ARG PGPORT
ENV PGPORT=${PGPORT}

ARG PGUSER
ENV PGUSER=${PGUSER}

ARG PGPASSWORD
ENV PGPASSWORD=${PGPASSWORD}


WORKDIR /usr/src/app

COPY package.json ./
COPY yarn.lock ./

RUN yarn install --production=true --frozen-lockfile


COPY . .

COPY --from=development /usr/src/app/dist ./dist

CMD ["node", "dist/src/main.js"]
