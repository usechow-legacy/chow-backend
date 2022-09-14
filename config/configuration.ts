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
      expiresIn: parseInt(process.env.JWT_AT_EXPIRE_IN),
    },
    rt: {
      secret: process.env.JWT_RT_SECRET,
      expiresIn: parseInt(process.env.JWT_RT_EXPIRE_IN),
    },
  },
  mail: {
    smtp: process.env.MAIL_SMTP,
    port: parseInt(process.env.MAIL_PORT),
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASSWORD,
  },
  spaces: {
    bucket: process.env.SPACES_BUCKET,
    region: process.env.SPACES_REGION,
    key: {
      access: process.env.SPACES_ACCESS_KEY,
      secret: process.env.SPACES_SECRET_KEY,
    },
  },
  keys: {
    newRelic: process.env.NEW_RELIC_LICENCE_KEY,
  },
});
