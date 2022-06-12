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
  spaces: {
    bucket: process.env.SPACES_BUCKET,
    region: process.env.SPACES_REGION,
    accessKey: process.env.SPACES_ACCESS_KEY,
    secretKey: process.env.SPACES_SECRET_KEY,
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expireIn: parseInt(process.env.JWT_EXPIRE_IN) || 3600,
  },
});
