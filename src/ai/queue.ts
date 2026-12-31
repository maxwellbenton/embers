export class QueueBusyError extends Error {}

/**
 * The model runs on one device, so only one request runs at a time. Talking to the player
 * always goes ahead of background work, and background work is skipped when anything is waiting.
 */
export class AiQueue {
  private running = false;
  private waiting: (() => void)[] = [];

  constructor(private timeoutMs = 30_000) {}

  async run<T>(job: (signal: AbortSignal) => Promise<T>, priority: 'dialogue' | 'background'): Promise<T> {
    if (priority === 'background' && this.waiting.length) throw new QueueBusyError();
    if (this.running) await new Promise<void>((resolve) => this.waiting.push(resolve));
    this.running = true;

    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        abort.abort();
        reject(new Error('The model took too long'));
      }, this.timeoutMs);
    });

    try {
      return await Promise.race([job(abort.signal), timeout]);
    } finally {
      clearTimeout(timer);
      const next = this.waiting.shift();
      if (next) next();
      else this.running = false;
    }
  }
}

export const aiQueue = new AiQueue();
