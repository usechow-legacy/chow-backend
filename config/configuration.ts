export default () => ({
  port: parseInt(process.env.PORT) || 8080,
  env: process.env.NODE_ENV,
  database: {
    name: process.env.PGDATABASE,
    host: process.env.PGHOST,
    password: process.env.PGPASSWORD,
    port: parseInt(process.env.PGPORT),
    user: process.env.PGUSER,
    certificate: process.env.DB_CERT,
  },
  jwt: {
    at: {
      secret: process.env.JWT_AT_SECRET,
      expiresIn: process.env.JWT_AT_EXPIRE_IN, // 30 seconds
    },
    rt: {
      secret: process.env.JWT_RT_SECRET,
      expiresIn: process.env.JWT_RT_EXPIRE_IN, // 30 days
    },
  },
  keys: {
    newRelic: process.env.NEW_RELIC_LICENCE_KEY,
  },
});
