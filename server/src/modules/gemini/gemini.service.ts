import { GoogleGenAI } from '@google/genai';
import { env } from '../../config/env.js';
import { GeminiUsage } from '../../database/models/index.js';
import { logger } from '../../utils/logger.js';
import { RateLimitError, ServiceUnavailableError } from '../../utils/errors.js';
import { geminiConfigStore } from './geminiConfig.service.js';
import { globalRateLimiter } from './rateLimiter.service.js';
import { geminiRequestQueue } from './requestQueue.service.js';
import { geminiCircuitBreaker } from './circuitBreaker.service.js';

export interface GeminiCallMetadata {
  userId?: string;
  challengeId?: string;
  operation: 'evaluate_prompt' | 'simulate_and_evaluate';
  dedupeKey?: string;
  priority?: number;
}

export interface GeminiJsonCallOptions<T> {
  systemInstruction: string;
  userInput: string;
  jsonSchema: Record<string, unknown>;
  temperature?: number;
  maxOutputTokens?: number;
  metadata: GeminiCallMetadata;
  mockResponder?: () => T;
}

export interface GeminiTextCallOptions {
  systemInstruction?: string;
  userInput: string;
  temperature?: number;
  maxOutputTokens?: number;
  metadata: GeminiCallMetadata;
  mockResponder?: () => string;
}

function estimateTokens(text: string, systemText = ''): number {
  return Math.ceil((text.length + systemText.length) / 4) + 250;
}

function extractHttpStatus(err: unknown): number | undefined {
  if (typeof err === 'object' && err !== null) {
    const e = err as Record<string, unknown>;
    if (typeof e.status === 'number') return e.status;
    if (typeof e.statusCode === 'number') return e.statusCode;
    if (typeof e.code === 'number') return e.code;
  }
  return undefined;
}

function extractRetryAfterMs(err: unknown): number | undefined {
  if (typeof err === 'object' && err !== null) {
    const e = err as Record<string, unknown>;
    const headers = e.headers as Record<string, string> | undefined;
    const retryAfter = headers?.['retry-after'] ?? headers?.['Retry-After'];
    if (retryAfter) {
      const sec = Number(retryAfter);
      if (!Number.isNaN(sec) && sec > 0) return sec * 1000;
    }
  }
  return undefined;
}

function isTransientError(status: number | undefined, err: unknown): boolean {
  if (status && [429, 500, 502, 503, 504].includes(status)) return true;
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    return (
      msg.includes('timeout') ||
      msg.includes('econnreset') ||
      msg.includes('etimedout') ||
      msg.includes('network') ||
      msg.includes('rate limit') ||
      msg.includes('429') ||
      msg.includes('503')
    );
  }
  return false;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class GeminiService {
  private client: GoogleGenAI | null = null;

  private getClient(): GoogleGenAI {
    if (!this.client) {
      if (!env.GEMINI_API_KEY) {
        throw new ServiceUnavailableError(
          'Gemini API key is not configured on the server. Enable GEMINI_MOCK_MODE=true for local development or set GEMINI_API_KEY.'
        );
      }
      this.client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    }
    return this.client;
  }

  public async recordUsage(entry: {
    userId?: string;
    challengeId?: string;
    modelName: string;
    operation: 'evaluate_prompt' | 'simulate_and_evaluate';
    status: 'success' | 'cache_hit' | 'rate_limited' | 'error' | 'circuit_open' | 'mock';
    httpStatus?: number;
    estimatedInputTokens: number;
    actualInputTokens?: number;
    actualOutputTokens?: number;
    latencyMs: number;
    errorCode?: string;
  }): Promise<void> {
    try {
      await GeminiUsage.create(entry);
    } catch (err) {
      logger.warn({ err }, 'Failed to persist GeminiUsage record');
    }
  }

  public async generateStructuredJson<T>(options: GeminiJsonCallOptions<T>): Promise<{
    data: T;
    modelName: string;
    source: 'gemini' | 'mock_gemini';
  }> {
    const cfg = geminiConfigStore.get();
    const estTokens = estimateTokens(options.userInput, options.systemInstruction);

    if (cfg.mockMode && options.mockResponder) {
      const start = Date.now();
      const data = options.mockResponder();
      await this.recordUsage({
        userId: options.metadata.userId,
        challengeId: options.metadata.challengeId,
        modelName: `${cfg.model} (mock)`,
        operation: options.metadata.operation,
        status: 'mock',
        estimatedInputTokens: estTokens,
        latencyMs: Date.now() - start,
      });
      return { data, modelName: `${cfg.model} (mock)`, source: 'mock_gemini' };
    }

    return geminiRequestQueue.enqueue(
      `json:${options.metadata.operation}:${Date.now()}`,
      async () => {
        const start = Date.now();
        try {
          geminiCircuitBreaker.assertCanExecute();
        } catch (err) {
          await this.recordUsage({
            userId: options.metadata.userId,
            challengeId: options.metadata.challengeId,
            modelName: cfg.model,
            operation: options.metadata.operation,
            status: 'circuit_open',
            estimatedInputTokens: estTokens,
            latencyMs: Date.now() - start,
            errorCode: 'CIRCUIT_OPEN',
          });
          throw err;
        }

        try {
          await globalRateLimiter.consumeQuota(estTokens);
        } catch (err) {
          await this.recordUsage({
            userId: options.metadata.userId,
            challengeId: options.metadata.challengeId,
            modelName: cfg.model,
            operation: options.metadata.operation,
            status: 'rate_limited',
            httpStatus: 429,
            estimatedInputTokens: estTokens,
            latencyMs: Date.now() - start,
            errorCode: 'LOCAL_QUOTA_EXCEEDED',
          });
          throw err;
        }

        const result = await this.executeWithRetry(async () => {
          const client = this.getClient();
          const interaction = await client.interactions.create({
            model: cfg.model,
            input: options.userInput,
            system_instruction: options.systemInstruction,
            response_format: options.jsonSchema,
            response_mime_type: 'application/json',
            generation_config: {
              temperature: options.temperature ?? 0.1,
              max_output_tokens: options.maxOutputTokens ?? cfg.maxOutputTokens,
            },
            store: false,
          });

          const rawText = interaction.output_text ?? '';
          if (!rawText.trim()) {
            throw new ServiceUnavailableError('Gemini returned an empty evaluation response.');
          }

          const parsed = JSON.parse(rawText) as T;
          return {
            parsed,
            usage: interaction.usage,
          };
        }, options.metadata, cfg.model, estTokens, start);

        return {
          data: result.parsed,
          modelName: cfg.model,
          source: 'gemini',
        };
      },
      {
        priority: options.metadata.priority ?? 2,
        dedupeKey: options.metadata.dedupeKey,
      }
    );
  }

  public async generateText(options: GeminiTextCallOptions): Promise<{
    text: string;
    modelName: string;
    source: 'gemini' | 'mock_gemini';
  }> {
    const cfg = geminiConfigStore.get();
    const estTokens = estimateTokens(options.userInput, options.systemInstruction ?? '');

    if (cfg.mockMode && options.mockResponder) {
      const start = Date.now();
      const text = options.mockResponder();
      await this.recordUsage({
        userId: options.metadata.userId,
        challengeId: options.metadata.challengeId,
        modelName: `${cfg.model} (mock)`,
        operation: options.metadata.operation,
        status: 'mock',
        estimatedInputTokens: estTokens,
        latencyMs: Date.now() - start,
      });
      return { text, modelName: `${cfg.model} (mock)`, source: 'mock_gemini' };
    }

    return geminiRequestQueue.enqueue(
      `text:${options.metadata.operation}:${Date.now()}`,
      async () => {
        const start = Date.now();
        try {
          geminiCircuitBreaker.assertCanExecute();
        } catch (err) {
          await this.recordUsage({
            userId: options.metadata.userId,
            challengeId: options.metadata.challengeId,
            modelName: cfg.model,
            operation: options.metadata.operation,
            status: 'circuit_open',
            estimatedInputTokens: estTokens,
            latencyMs: Date.now() - start,
            errorCode: 'CIRCUIT_OPEN',
          });
          throw err;
        }

        try {
          await globalRateLimiter.consumeQuota(estTokens);
        } catch (err) {
          await this.recordUsage({
            userId: options.metadata.userId,
            challengeId: options.metadata.challengeId,
            modelName: cfg.model,
            operation: options.metadata.operation,
            status: 'rate_limited',
            httpStatus: 429,
            estimatedInputTokens: estTokens,
            latencyMs: Date.now() - start,
            errorCode: 'LOCAL_QUOTA_EXCEEDED',
          });
          throw err;
        }

        const result = await this.executeWithRetry(async () => {
          const client = this.getClient();
          const interaction = await client.interactions.create({
            model: cfg.model,
            input: options.userInput,
            ...(options.systemInstruction ? { system_instruction: options.systemInstruction } : {}),
            generation_config: {
              temperature: options.temperature ?? 0.5,
              max_output_tokens: options.maxOutputTokens ?? cfg.maxOutputTokens,
            },
            store: false,
          });

          const rawText = interaction.output_text ?? '';
          if (!rawText.trim()) {
            throw new ServiceUnavailableError('Gemini returned an empty simulation response.');
          }
          return {
            parsed: rawText.trim(),
            usage: interaction.usage,
          };
        }, options.metadata, cfg.model, estTokens, start);

        return {
          text: result.parsed,
          modelName: cfg.model,
          source: 'gemini',
        };
      },
      {
        priority: options.metadata.priority ?? 2,
        dedupeKey: options.metadata.dedupeKey,
      }
    );
  }

  private async executeWithRetry<R>(
    fn: () => Promise<{ parsed: R; usage?: { total_input_tokens?: number; total_output_tokens?: number } }>,
    metadata: GeminiCallMetadata,
    modelName: string,
    estTokens: number,
    startTime: number
  ): Promise<{ parsed: R; usage?: { total_input_tokens?: number; total_output_tokens?: number } }> {
    const cfg = geminiConfigStore.get();
    let lastErr: unknown;

    for (let attempt = 0; attempt <= cfg.retryMaxAttempts; attempt++) {
      try {
        const res = await fn();
        geminiCircuitBreaker.recordSuccess();
        await this.recordUsage({
          userId: metadata.userId,
          challengeId: metadata.challengeId,
          modelName,
          operation: metadata.operation,
          status: 'success',
          httpStatus: 200,
          estimatedInputTokens: estTokens,
          actualInputTokens: res.usage?.total_input_tokens,
          actualOutputTokens: res.usage?.total_output_tokens,
          latencyMs: Date.now() - startTime,
        });
        return res;
      } catch (err) {
        lastErr = err;
        const status = extractHttpStatus(err);
        const transient = isTransientError(status, err);

        // Never retry client/auth/validation errors
        if (!transient || attempt === cfg.retryMaxAttempts) {
          if (transient) {
            geminiCircuitBreaker.recordFailure();
          }
          await this.recordUsage({
            userId: metadata.userId,
            challengeId: metadata.challengeId,
            modelName,
            operation: metadata.operation,
            status: status === 429 ? 'rate_limited' : 'error',
            httpStatus: status,
            estimatedInputTokens: estTokens,
            latencyMs: Date.now() - startTime,
            errorCode: err instanceof Error ? err.message.slice(0, 120) : 'GEMINI_ERROR',
          });

          if (status === 429) {
            const retryAfterMs = extractRetryAfterMs(err);
            throw new RateLimitError(
              'AI evaluation is temporarily busy due to upstream rate limits. Your prompt is saved—please retry shortly.',
              retryAfterMs ? Math.ceil(retryAfterMs / 1000) : 15
            );
          }

          if (transient) {
            throw new ServiceUnavailableError(
              'AI evaluation service experienced a temporary error. Your prompt is saved—please retry.'
            );
          }

          throw err;
        }

        // Exponential backoff with jitter (respect Retry-After if present)
        const retryAfterMs = extractRetryAfterMs(err);
        const expDelay = cfg.retryBaseDelayMs * Math.pow(2, attempt);
        const jitter = Math.floor(Math.random() * 400);
        const delayMs = Math.max(retryAfterMs ?? 0, expDelay + jitter);

        logger.warn(
          { attempt: attempt + 1, delayMs, status },
          'Transient Gemini error; backing off before retry'
        );
        await sleep(delayMs);
      }
    }

    throw lastErr;
  }
}

export const geminiService = new GeminiService();
