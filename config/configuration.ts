export default () => ({
  port: parseInt(process.env.PORT) || 8080,
  env: process.env.NODE_ENV,
  database: {
    name: process.env.PGDATABASE,
    host: process.env.PGHOST,
    password: process.env.PGPASSWORD,
    port: parseInt(process.env.PGPORT),
    user: process.env.PGUSER,
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expireIn: parseInt(process.env.JWT_EXPIRE_IN) || 3600,
  },
  keys: {
    newRelic: process.env.NEW_RELIC_LICENCE_KEY,
  },
});
