import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  DATABASE_URL: z.string(),
  PORT: z.string().default('3000'),
  JWT_SECRET: z.string(),
  JWT_REFRESH_SECRET: z.string(),
  JWT_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  BASE_URL: z.string().default('http://localhost:3000'),
  HOST: z.string().default('localhost'),
  B2_REGION: z.string(),
  B2_ENDPOINT: z.string(),
  B2_ACCESS_KEY_ID: z.string(),
  B2_SECRET_ACCESS_KEY: z.string(),
  B2_BUCKET_NAME: z.string(),
  B2_FILE_NAME_PREFIX: z.string(),
  DEEPLINK_SCHEME: z.string(),
  ANDROID_PACKAGE_NAME: z.string(),
  IOS_APP_STORE_ID: z.string(),
  IOS_BUNDLE_ID: z.string(),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  console.error('Invalid environment variables:', _env.error.format());
  throw new Error('Invalid environment variables');
}

_env.data.BASE_URL = `http://${_env.data.HOST}:${_env.data.PORT}`;
export const env = _env.data;
