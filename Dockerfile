FROM node:16

WORKDIR /usr/src/app

# Install app dependencies
# A wildcard is used to ensure both package.json AND package-lock.json are copied
# where available (npm@5+)
COPY package*.json ./
COPY prisma ./prisma/

RUN yarn
# If you are building your code for production
# RUN npm ci --only=production

COPY . .

RUN yarn prisma:migrate:deploy
RUN npm run build

EXPOSE 3000

CMD [ "node", "dist/main.js" ]