import { env } from '../../config/env.js';

export interface GeminiRuntimeConfig {
  model: string;
  mockMode: boolean;
  maxRequestsPerMinute: number;
  maxTokensPerMinute: number;
  maxDailyRequests: number;
  maxConcurrentRequests: number;
  maxOutputTokens: number;
  requestTimeoutMs: number;
  queueMaxSize: number;
  retryMaxAttempts: number;
  retryBaseDelayMs: number;
  circuitBreakerThreshold: number;
  circuitBreakerResetMs: number;
}

class GeminiConfigStore {
  private config: GeminiRuntimeConfig = {
    model: env.GEMINI_MODEL,
    mockMode: env.GEMINI_MOCK_MODE || (!env.GEMINI_API_KEY && env.NODE_ENV !== 'production'),
    maxRequestsPerMinute: env.GEMINI_MAX_REQUESTS_PER_MINUTE,
    maxTokensPerMinute: env.GEMINI_MAX_TOKENS_PER_MINUTE,
    maxDailyRequests: env.GEMINI_MAX_DAILY_REQUESTS,
    maxConcurrentRequests: env.GEMINI_MAX_CONCURRENT_REQUESTS,
    maxOutputTokens: env.GEMINI_MAX_OUTPUT_TOKENS,
    requestTimeoutMs: env.GEMINI_REQUEST_TIMEOUT_MS,
    queueMaxSize: env.GEMINI_QUEUE_MAX_SIZE,
    retryMaxAttempts: env.GEMINI_RETRY_MAX_ATTEMPTS,
    retryBaseDelayMs: env.GEMINI_RETRY_BASE_DELAY_MS,
    circuitBreakerThreshold: env.GEMINI_CIRCUIT_BREAKER_THRESHOLD,
    circuitBreakerResetMs: env.GEMINI_CIRCUIT_BREAKER_RESET_MS,
  };

  get(): GeminiRuntimeConfig {
    return { ...this.config };
  }

  update(patch: Partial<GeminiRuntimeConfig>): GeminiRuntimeConfig {
    this.config = { ...this.config, ...patch };
    return this.get();
  }
}

export const geminiConfigStore = new GeminiConfigStore();
