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
      secret: process.env.JWT_SECRET,
      // After test change the following value with an env var
      expiresIn: 60, // 1 minute
    },
    rt: {
      // After test change the following values with env vars
      secret: 'test-secret',
      expiresIn: 60 * 2, // 2 minutes
    },
  },
  keys: {
    newRelic: process.env.NEW_RELIC_LICENCE_KEY,
  },
});
