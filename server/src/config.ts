import 'dotenv/config';
import path from 'node:path';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
}

const serverRoot = path.resolve(import.meta.dirname, '..');
const dataDir = path.resolve(process.env.DATA_DIR ?? path.join(serverRoot, 'data'));

export const config = {
  port: Number(process.env.PORT ?? 8000),
  isProd: process.env.NODE_ENV === 'production',
  gammaUrl: process.env.GAMMA_URL ?? 'https://auth.chalmers.it',
  clientId: required('CLIENT_ID'),
  clientSecret: required('CLIENT_SECRET'),
  gammaApiKeyId: required('GAMMA_API_KEY_ID'),
  gammaApiToken: required('GAMMA_API_TOKEN'),
  gammaAdminAuthority: process.env.GAMMA_ADMIN_AUTHORITY ?? 'admin',
  redirectUri: required('REDIRECT_URI'),
  sessionSecret: required('SESSION_SECRET'),
  dataDir,
  uploadDir: path.join(dataDir, 'uploads'),
  clientDist: path.resolve(serverRoot, '../client/dist'),
};
