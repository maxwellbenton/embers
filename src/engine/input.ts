import { GameInput } from '../game/types';

export class InputManager {
  private keys: Set<string> = new Set();
  private justPressed: Set<string> = new Set();
  public input: GameInput = {
    up: false,
    down: false,
    left: false,
    right: false,
    interact: false,
    inventory: false,
    build: false,
  };

  constructor() {
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  init(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  destroy(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (!this.keys.has(e.code)) {
      this.justPressed.add(e.code);
    }
    this.keys.add(e.code);
    this.updateInput();
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
    this.justPressed.delete(e.code);
    this.updateInput();
  }

  private updateInput(): void {
    // WASD + Arrow keys for movement
    this.input.up = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    this.input.down = this.keys.has('KeyS') || this.keys.has('ArrowDown');
    this.input.left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    this.input.right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    
    // Action keys
    this.input.interact = this.keys.has('KeyE');
    this.input.inventory = this.keys.has('KeyI');
    this.input.build = this.keys.has('KeyB');
  }

  wasJustPressed(code: string): boolean {
    const pressed = this.justPressed.has(code);
    if (pressed) {
      this.justPressed.delete(code);
    }
    return pressed;
  }

  reset(): void {
    this.keys.clear();
    this.justPressed.clear();
    this.updateInput();
  }
}
