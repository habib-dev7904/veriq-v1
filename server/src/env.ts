import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT ?? 3001),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  blockPrivateHosts: process.env.BLOCK_PRIVATE_HOSTS === 'true',
  enableDemoAgent: process.env.ENABLE_DEMO_AGENT !== 'false',
  maxResponseChars: 1_000_000,
  jwtSecret: process.env.JWT_SECRET ?? (process.env.NODE_ENV === 'production' ? '' : 'local-development-secret-change-this-before-deploying'),
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? '',
  isProduction: process.env.NODE_ENV === 'production',
};

if (env.jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be set to a random secret of at least 32 characters.');
}
