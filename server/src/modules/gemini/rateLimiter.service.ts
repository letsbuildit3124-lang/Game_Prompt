import { RateLimitError } from '../../utils/errors.js';
import { geminiConfigStore } from './geminiConfig.service.js';

export interface QuotaCheckResult {
  allowed: boolean;
  mode: 'in_memory_global';
  rpmRemaining: number;
  dailyRemaining: number;
  retryAfterSeconds?: number;
}

export class GlobalRateLimiter {
  private minuteBucket = { windowStart: 0, requests: 0, tokens: 0 };
  private dailyBucket = { dayKey: '', requests: 0 };

  public getStatus(): {
    mode: 'in_memory_global';
    minuteRequestsUsed: number;
    minuteTokensUsed: number;
    dailyRequestsUsed: number;
  } {
    const nowMin = Math.floor(Date.now() / 60000);
    const dayKey = new Date().toISOString().slice(0, 10);
    return {
      mode: 'in_memory_global',
      minuteRequestsUsed:
        this.minuteBucket.windowStart === nowMin ? this.minuteBucket.requests : 0,
      minuteTokensUsed:
        this.minuteBucket.windowStart === nowMin ? this.minuteBucket.tokens : 0,
      dailyRequestsUsed:
        this.dailyBucket.dayKey === dayKey ? this.dailyBucket.requests : 0,
    };
  }

  public async consumeQuota(estimatedTokens: number): Promise<QuotaCheckResult> {
    const cfg = geminiConfigStore.get();
    const nowMin = Math.floor(Date.now() / 60000);
    if (this.minuteBucket.windowStart !== nowMin) {
      this.minuteBucket = { windowStart: nowMin, requests: 0, tokens: 0 };
    }

    const dayKey = new Date().toISOString().slice(0, 10);
    if (this.dailyBucket.dayKey !== dayKey) {
      this.dailyBucket = { dayKey, requests: 0 };
    }

    if (this.minuteBucket.requests + 1 > cfg.maxRequestsPerMinute) {
      const secondsLeft = 60 - (Math.floor(Date.now() / 1000) % 60);
      throw new RateLimitError(
        `AI evaluation is temporarily busy (RPM limit). Your prompt is saved—please retry in ${secondsLeft}s.`,
        secondsLeft
      );
    }

    if (this.minuteBucket.tokens + estimatedTokens > cfg.maxTokensPerMinute) {
      const secondsLeft = 60 - (Math.floor(Date.now() / 1000) % 60);
      throw new RateLimitError(
        `AI token budget for this minute is full. Your prompt is saved—please retry in ${secondsLeft}s.`,
        secondsLeft
      );
    }

    if (this.dailyBucket.requests + 1 > cfg.maxDailyRequests) {
      throw new RateLimitError(
        'Daily AI evaluation budget has been reached. Non-AI missions remain available.',
        3600
      );
    }

    this.minuteBucket.requests += 1;
    this.minuteBucket.tokens += Math.max(1, Math.ceil(estimatedTokens));
    this.dailyBucket.requests += 1;

    return {
      allowed: true,
      mode: 'in_memory_global',
      rpmRemaining: cfg.maxRequestsPerMinute - this.minuteBucket.requests,
      dailyRemaining: cfg.maxDailyRequests - this.dailyBucket.requests,
    };
  }
}

export const globalRateLimiter = new GlobalRateLimiter();
