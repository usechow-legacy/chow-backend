export default () => ({
  port: parseInt(process.env.PORT) || 8080,
  host: process.env.HOST,
  env: process.env.NODE_ENV,
  app_url: process.env.APP_URL,
  chowInternalKey: process.env.CHOW_INTERNAL_KEY as string,
  database: {
    name: process.env.PGDATABASE,
    host: process.env.PGHOST,
    password: process.env.PGPASSWORD,
    port: parseInt(process.env.PGPORT),
    user: process.env.PGUSER,
    certificate: process.env.DB_CERT,
  },
  redis: {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT,
    ttl: parseInt(process.env.REDIS_TTL),
    username: process.env.REDIS_USERNAME,
    password: process.env.REDIS_PASSWORD,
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
  payments: {
    stripe: {
      public: process.env.STRIPE_PUBLIC_KEY,
      private: process.env.STRIPE_PRIVATE_KEY,
    },
  },
  loops: {
    apiKey: process.env.LOOPS_API_KEY as string,
  },
});
