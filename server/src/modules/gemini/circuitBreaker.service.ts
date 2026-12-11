import { ServiceUnavailableError } from '../../utils/errors.js';
import { logger } from '../../utils/logger.js';
import { geminiConfigStore } from './geminiConfig.service.js';

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export class CircuitBreaker {
  private state: CircuitState = 'CLOSED';
  private failureCount = 0;
  private openedAt = 0;

  public getState(): { state: CircuitState; failureCount: number } {
    this.evaluateTransition();
    return { state: this.state, failureCount: this.failureCount };
  }

  private evaluateTransition(): void {
    if (this.state === 'OPEN') {
      const cfg = geminiConfigStore.get();
      if (Date.now() - this.openedAt >= cfg.circuitBreakerResetMs) {
        this.state = 'HALF_OPEN';
        logger.info('Gemini circuit breaker transitioning to HALF_OPEN');
      }
    }
  }

  public assertCanExecute(): void {
    this.evaluateTransition();
    if (this.state === 'OPEN') {
      throw new ServiceUnavailableError(
        'AI evaluation is temporarily paused to recover from upstream errors. Your prompt is saved—please retry in a moment.'
      );
    }
  }

  public recordSuccess(): void {
    if (this.state !== 'CLOSED' || this.failureCount > 0) {
      logger.info('Gemini circuit breaker reset to CLOSED');
    }
    this.state = 'CLOSED';
    this.failureCount = 0;
  }

  public recordFailure(): void {
    const cfg = geminiConfigStore.get();
    this.failureCount += 1;
    if (this.failureCount >= cfg.circuitBreakerThreshold || this.state === 'HALF_OPEN') {
      this.state = 'OPEN';
      this.openedAt = Date.now();
      logger.warn(
        { failureCount: this.failureCount },
        'Gemini circuit breaker OPENED due to repeated failures'
      );
    }
  }

  public reset(): void {
    this.state = 'CLOSED';
    this.failureCount = 0;
    this.openedAt = 0;
  }
}

export const geminiCircuitBreaker = new CircuitBreaker();
