import { MapData, Entity, Tile } from '../game/types';
import { Camera, worldToScreen } from './camera';
import { TILE_SIZE, TILE_SCALE, getTileColor, ditherColor } from '../world/tiles';

const SCALED_TILE_SIZE = TILE_SIZE * TILE_SCALE;

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Failed to get 2D context');
    }
    this.ctx = ctx;
    
    // Pixelated rendering
    this.ctx.imageSmoothingEnabled = false;
    
    this.resize();
  }

  resize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    
    this.canvas.width = parent.clientWidth;
    this.canvas.height = parent.clientHeight;
    this.ctx.imageSmoothingEnabled = false;
  }

  clear(): void {
    this.ctx.fillStyle = '#14140f'; // --soot background
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  renderMap(map: MapData, camera: Camera): void {
    const tilesWide = Math.ceil(this.canvas.width / SCALED_TILE_SIZE) + 1;
    const tilesHigh = Math.ceil(this.canvas.height / SCALED_TILE_SIZE) + 1;
    
    const startX = Math.floor(camera.x);
    const startY = Math.floor(camera.y);
    
    for (let ty = 0; ty < tilesHigh; ty++) {
      for (let tx = 0; tx < tilesWide; tx++) {
        const worldX = startX + tx;
        const worldY = startY + ty;
        
        if (worldX < 0 || worldX >= map.width || worldY < 0 || worldY >= map.height) {
          continue;
        }
        
        const tile = map.tiles[worldY * map.width + worldX];
        this.renderTile(tile, worldX, worldY, camera);
      }
    }
  }

  private renderTile(tile: Tile, worldX: number, worldY: number, camera: Camera): void {
    const screen = worldToScreen(worldX, worldY, camera, SCALED_TILE_SIZE);
    const baseColor = getTileColor(tile);
    const color = ditherColor(baseColor, worldX, worldY);
    
    this.ctx.fillStyle = color;
    this.ctx.fillRect(
      Math.floor(screen.x),
      Math.floor(screen.y),
      SCALED_TILE_SIZE,
      SCALED_TILE_SIZE
    );
  }

  renderEntities(entities: Entity[], camera: Camera): void {
    for (const entity of entities) {
      const screen = worldToScreen(entity.x, entity.y, camera, SCALED_TILE_SIZE);
      
      // Simple colored squares for now
      let color = '#d8d3c3'; // --bone default
      let size = 0.5; // default half-tile
      
      switch (entity.type) {
        case 'player':
          color = '#7fb069'; // --signal green
          break;
        case 'npc':
          color = '#d8d3c3'; // --bone
          break;
        case 'enemy':
          color = '#b4552d'; // --rust red
          break;
        case 'loot':
          color = '#f4d35e'; // yellowish
          break;
        case 'structure':
          color = '#8b6f47'; // brownish (wood/scrap structures)
          size = 0.8; // larger for visibility
          break;
      }
      
      this.ctx.fillStyle = color;
      const margin = (1 - size) / 2;
      this.ctx.fillRect(
        Math.floor(screen.x + SCALED_TILE_SIZE * margin),
        Math.floor(screen.y + SCALED_TILE_SIZE * margin),
        Math.floor(SCALED_TILE_SIZE * size),
        Math.floor(SCALED_TILE_SIZE * size)
      );
    }
  }

  render(map: MapData, entities: Entity[], camera: Camera): void {
    this.clear();
    this.renderMap(map, camera);
    this.renderEntities(entities, camera);
  }
}
