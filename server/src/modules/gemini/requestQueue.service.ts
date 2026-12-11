import { RateLimitError, ServiceUnavailableError } from '../../utils/errors.js';
import { geminiConfigStore } from './geminiConfig.service.js';

interface QueuedTask<T> {
  id: string;
  priority: number;
  fn: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
  enqueuedAt: number;
  timeoutHandle?: ReturnType<typeof setTimeout>;
}

export class GeminiRequestQueue {
  private activeCount = 0;
  private queue: QueuedTask<unknown>[] = [];
  private inFlightDedupe = new Map<string, Promise<unknown>>();

  public getMetrics(): { activeCount: number; queueLength: number; inFlightCount: number } {
    return {
      activeCount: this.activeCount,
      queueLength: this.queue.length,
      inFlightCount: this.inFlightDedupe.size,
    };
  }

  public enqueue<T>(
    taskId: string,
    fn: () => Promise<T>,
    options: { priority?: number; dedupeKey?: string } = {}
  ): Promise<T> {
    const { priority = 1, dedupeKey } = options;

    if (dedupeKey && this.inFlightDedupe.has(dedupeKey)) {
      return this.inFlightDedupe.get(dedupeKey) as Promise<T>;
    }

    const cfg = geminiConfigStore.get();

    const promise = new Promise<T>((resolve, reject) => {
      if (this.activeCount < cfg.maxConcurrentRequests) {
        this.runTask({ id: taskId, priority, fn, resolve, reject, enqueuedAt: Date.now() });
        return;
      }

      if (this.queue.length >= cfg.queueMaxSize) {
        reject(
          new RateLimitError(
            'AI evaluation queue is full due to high demand. Your prompt is saved—please retry shortly.',
            10
          )
        );
        return;
      }

      const task: QueuedTask<T> = {
        id: taskId,
        priority,
        fn,
        resolve,
        reject,
        enqueuedAt: Date.now(),
      };

      task.timeoutHandle = setTimeout(() => {
        const idx = this.queue.indexOf(task as QueuedTask<unknown>);
        if (idx !== -1) {
          this.queue.splice(idx, 1);
          reject(
            new ServiceUnavailableError(
              'AI evaluation timed out waiting in queue. Your prompt is saved—please retry.'
            )
          );
        }
      }, cfg.requestTimeoutMs);

      this.queue.push(task as QueuedTask<unknown>);
      this.queue.sort((a, b) => b.priority - a.priority || a.enqueuedAt - b.enqueuedAt);
    });

    if (dedupeKey) {
      this.inFlightDedupe.set(dedupeKey, promise);
      promise.finally(() => {
        this.inFlightDedupe.delete(dedupeKey);
      });
    }

    return promise;
  }

  private runTask<T>(task: QueuedTask<T>): void {
    if (task.timeoutHandle) {
      clearTimeout(task.timeoutHandle);
    }

    this.activeCount += 1;
    task
      .fn()
      .then((res) => task.resolve(res))
      .catch((err) => task.reject(err))
      .finally(() => {
        this.activeCount = Math.max(0, this.activeCount - 1);
        this.pump();
      });
  }

  private pump(): void {
    const cfg = geminiConfigStore.get();
    while (this.activeCount < cfg.maxConcurrentRequests && this.queue.length > 0) {
      const next = this.queue.shift();
      if (next) {
        this.runTask(next);
      }
    }
  }
}

export const geminiRequestQueue = new GeminiRequestQueue();
