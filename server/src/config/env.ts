import dotenv from 'dotenv';
import { z } from 'zod';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from project root or server root
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),

  MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/prompt_quest'),
  USE_IN_MEMORY_DB: z
    .string()
    .optional()
    .transform((v) => v === 'true'),

  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET must be at least 16 characters')
    .default('dev-only-secret-change-in-production-32chars'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECURE: z
    .string()
    .optional()
    .transform((v) => v === 'true'),

  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-3.8-flash'),
  GEMINI_MOCK_MODE: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  GEMINI_MAX_REQUESTS_PER_MINUTE: z.coerce.number().int().positive().default(15),
  GEMINI_MAX_TOKENS_PER_MINUTE: z.coerce.number().int().positive().default(100000),
  GEMINI_MAX_DAILY_REQUESTS: z.coerce.number().int().positive().default(500),
  GEMINI_MAX_CONCURRENT_REQUESTS: z.coerce.number().int().positive().default(3),
  GEMINI_MAX_OUTPUT_TOKENS: z.coerce.number().int().positive().default(1024),
  GEMINI_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(25000),
  GEMINI_QUEUE_MAX_SIZE: z.coerce.number().int().positive().default(25),
  GEMINI_RETRY_MAX_ATTEMPTS: z.coerce.number().int().min(0).max(5).default(2),
  GEMINI_RETRY_BASE_DELAY_MS: z.coerce.number().int().positive().default(1500),
  GEMINI_CIRCUIT_BREAKER_THRESHOLD: z.coerce.number().int().positive().default(5),
  GEMINI_CIRCUIT_BREAKER_RESET_MS: z.coerce.number().int().positive().default(60000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
