import type { Controls } from '../world/world';

const MOVES: Record<string, [number, number]> = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

const isTyping = (e: KeyboardEvent) =>
  e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);

/** Held keys for movement and attacking, plus a callback for single presses. */
export class Input {
  private held = new Set<string>();

  constructor(private onPress: (code: string) => void) {}

  start() {
    window.addEventListener('keydown', this.down);
    window.addEventListener('keyup', this.up);
    window.addEventListener('blur', this.release);
  }

  stop() {
    window.removeEventListener('keydown', this.down);
    window.removeEventListener('keyup', this.up);
    window.removeEventListener('blur', this.release);
    this.release();
  }

  release = () => this.held.clear();

  read(): Controls {
    let dx = 0;
    let dy = 0;
    for (const code of this.held) {
      dx += MOVES[code]?.[0] ?? 0;
      dy += MOVES[code]?.[1] ?? 0;
    }
    return { dx, dy, attack: this.held.has('Space') };
  }

  private down = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape' && !e.repeat) return this.onPress(e.code);
    if (isTyping(e)) return;
    this.held.add(e.code);
    if (!e.repeat) this.onPress(e.code);
  };

  private up = (e: KeyboardEvent) => this.held.delete(e.code);
}
