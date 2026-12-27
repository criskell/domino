import { signal } from '@angular/core';

const PASS_PAUSE_FACTOR = 1.6;

export class Pacer {
  readonly delay = signal(3500);
  readonly pending = signal<(() => void) | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  schedule(step: () => void, afterPass: boolean) {
    this.pending.set(step);
    const wait = this.delay() * (afterPass ? PASS_PAUSE_FACTOR : 1);
    if (wait) this.timer = setTimeout(() => this.resume(), wait);
  }

  resume() {
    const step = this.pending();
    if (!step) return;
    this.cancel();
    step();
  }

  setDelay(ms: number) {
    this.delay.set(ms);
    if (ms) this.resume();
  }

  cancel() {
    clearTimeout(this.timer);
    this.pending.set(null);
  }
}
