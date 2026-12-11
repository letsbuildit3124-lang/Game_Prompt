import { describe, it, expect, beforeEach } from 'vitest';
import { GlobalRateLimiter } from '../src/modules/gemini/rateLimiter.service.js';
import { GeminiRequestQueue } from '../src/modules/gemini/requestQueue.service.js';
import { CircuitBreaker } from '../src/modules/gemini/circuitBreaker.service.js';
import { geminiConfigStore } from '../src/modules/gemini/geminiConfig.service.js';
import { RateLimitError, ServiceUnavailableError } from '../src/utils/errors.js';

describe('Gemini Rate Limiter, Request Queue, and Circuit Breaker', () => {
  beforeEach(() => {
    geminiConfigStore.update({
      maxRequestsPerMinute: 3,
      maxTokensPerMinute: 10000,
      maxDailyRequests: 50,
      maxConcurrentRequests: 2,
      queueMaxSize: 2,
      circuitBreakerThreshold: 2,
      circuitBreakerResetMs: 200,
    });
  });

  it('enforces global RPM limit in memory', async () => {
    const limiter = new GlobalRateLimiter();
    await limiter.consumeQuota(100);
    await limiter.consumeQuota(100);
    await limiter.consumeQuota(100);

    await expect(limiter.consumeQuota(100)).rejects.toThrow(RateLimitError);
  });

  it('controls concurrency, rejects queue overflow, and deduplicates in-flight keys', async () => {
    const queue = new GeminiRequestQueue();
    let resolveFirst!: (v: string) => void;
    let resolveSecond!: (v: string) => void;

    const p1 = queue.enqueue(
      't1',
      () => new Promise<string>((r) => (resolveFirst = r)),
      { dedupeKey: 'same-key' }
    );
    // In-flight deduplication returns the same promise
    const p1Dup = queue.enqueue('t1-dup', async () => 'should-not-run', {
      dedupeKey: 'same-key',
    });
    expect(p1Dup).toBe(p1);

    const p2 = queue.enqueue('t2', () => new Promise<string>((r) => (resolveSecond = r)));
    // Queue capacity is 2 (active: 2, queued: 2)
    const p3 = queue.enqueue('t3', async () => 'ok3');
    const p4 = queue.enqueue('t4', async () => 'ok4');

    // 5th concurrent request overflows queue
    await expect(queue.enqueue('t5', async () => 'overflow')).rejects.toThrow(RateLimitError);

    resolveFirst('done1');
    resolveSecond('done2');

    expect(await p1).toBe('done1');
    expect(await p2).toBe('done2');
    expect(await p3).toBe('ok3');
    expect(await p4).toBe('ok4');
  });

  it('opens circuit breaker after threshold failures and recovers after reset timeout', async () => {
    const cb = new CircuitBreaker();
    cb.assertCanExecute();

    cb.recordFailure();
    expect(cb.getState().state).toBe('CLOSED');

    cb.recordFailure();
    expect(cb.getState().state).toBe('OPEN');
    expect(() => cb.assertCanExecute()).toThrow(ServiceUnavailableError);

    // Wait for reset window (200ms)
    await new Promise((r) => setTimeout(r, 220));
    expect(cb.getState().state).toBe('HALF_OPEN');

    cb.recordSuccess();
    expect(cb.getState().state).toBe('CLOSED');
  });
});
