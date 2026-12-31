import { Renderer } from './renderer';
import { InputManager } from './input';
import { Camera, updateCamera } from './camera';
import { useGameStore } from '../game/store';
import { TILE_SIZE, TILE_SCALE } from '../world/tiles';

const SCALED_TILE_SIZE = TILE_SIZE * TILE_SCALE;
const FIXED_TIMESTEP = 1000 / 60; // 60 FPS
const MAX_FRAME_TIME = 250; // Catch spiral of death
const DUSK_TICK_RATE = 0.05; // Dusk decreases by 0.05 per second

export class GameLoop {
  private renderer: Renderer;
  private input: InputManager;
  private camera: Camera;
  private rafId: number = 0;
  private accumulator: number = 0;
  private lastTime: number = 0;
  private running: boolean = false;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new Renderer(canvas);
    this.input = new InputManager();
    this.camera = {
      x: 0,
      y: 0,
      viewportWidth: canvas.width,
      viewportHeight: canvas.height,
    };

    // Bind methods to preserve 'this' context
    this.loop = this.loop.bind(this);
    this.handleResize = this.handleResize.bind(this);

    // Handle window resize
    window.addEventListener('resize', this.handleResize);
  }

  private handleResize(): void {
    this.renderer.resize();
    this.camera.viewportWidth = this.renderer['canvas'].width;
    this.camera.viewportHeight = this.renderer['canvas'].height;
  }

  start(): void {
    if (this.running) return;
    
    this.running = true;
    this.input.init();
    this.handleResize();
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  stop(): void {
    this.running = false;
    this.input.destroy();
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
    }
  }

  private loop(currentTime: number): void {
    if (!this.running) return;

    this.rafId = requestAnimationFrame(this.loop);

    const deltaTime = currentTime - this.lastTime;
    this.lastTime = currentTime;

    // Prevent spiral of death
    const frameTime = Math.min(deltaTime, MAX_FRAME_TIME);
    this.accumulator += frameTime;

    // Fixed timestep updates
    while (this.accumulator >= FIXED_TIMESTEP) {
      this.update(FIXED_TIMESTEP / 1000);
      this.accumulator -= FIXED_TIMESTEP;
    }

    // Render
    this.render();
  }

  private update(dt: number): void {
    const state = useGameStore.getState();
    
    // Skip update if paused
    if (state.meta.paused) return;

    // Handle UI toggles (with debounce)
    if (this.input.wasJustPressed('KeyI')) {
      state.toggleInventory();
    }
    if (this.input.wasJustPressed('KeyM')) {
      if (!state.run.inRun) {
        state.toggleZoneMap();
      }
    }
    if (this.input.wasJustPressed('KeyB')) {
      if (!state.run.inRun) {
        state.toggleBuildMenu();
      }
    }

    // Handle player movement input
    const { input } = this.input;
    let dx = 0;
    let dy = 0;

    if (input.up) dy -= 1;
    if (input.down) dy += 1;
    if (input.left) dx -= 1;
    if (input.right) dx += 1;

    // Normalize diagonal movement
    if (dx !== 0 && dy !== 0) {
      dx *= 0.707; // 1/sqrt(2)
      dy *= 0.707;
    }

    // Apply movement with speed
    if (dx !== 0 || dy !== 0) {
      const speed = state.player.speed * dt;
      state.movePlayer(dx * speed, dy * speed);
    }

    // Handle interact (E) - collect loot or talk to NPCs
    if (this.input.wasJustPressed('KeyE')) {
      const player = state.player;
      
      // First check for nearby NPCs
      const nearbyNpc = state.entities.find(
        (e) =>
          e.type === 'npc' &&
          Math.abs(e.x - player.x) < 1.5 &&
          Math.abs(e.y - player.y) < 1.5
      );
      if (nearbyNpc) {
        state.openDialogue(nearbyNpc.id);
      } else {
        // If no NPC nearby, check for loot
        const nearbyLoot = state.entities.find(
          (e) =>
            e.type === 'loot' &&
            Math.abs(e.x - player.x) < 1.5 &&
            Math.abs(e.y - player.y) < 1.5
        );
        if (nearbyLoot) {
          state.collectLoot(nearbyLoot.id);
        }
      }
    }

    // Tick dusk meter during runs
    if (state.run.inRun) {
      state.tickDusk(DUSK_TICK_RATE * dt * 60); // Scale by dt
    }

    // Update camera to follow player
    const player = state.player;
    const map = state.map;
    updateCamera(
      this.camera,
      player.x + 0.5,
      player.y + 0.5,
      map.width,
      map.height,
      SCALED_TILE_SIZE
    );
  }

  private render(): void {
    const state = useGameStore.getState();
    
    // Update player entity position to match player state
    const playerEntity = state.entities.find(e => e.id === 'player');
    if (playerEntity) {
      playerEntity.x = state.player.x;
      playerEntity.y = state.player.y;
    }

    this.renderer.render(state.map, state.entities, this.camera);
  }
}
