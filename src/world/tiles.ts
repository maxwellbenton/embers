import { Tile } from '../game/types';

// Tile properties
export interface TileInfo {
  walkable: boolean;
  color: string;
  char: string;
}

export const TILE_SIZE = 16; // Base tile size in pixels
export const TILE_SCALE = 3; // Scaled 3x for chunky look

export const TILE_INFO: Record<Tile, TileInfo> = {
  floor: { walkable: true, color: '#3a3a35', char: '.' },
  wall: { walkable: false, color: '#14140f', char: '#' },
  door: { walkable: true, color: '#5c4a72', char: '+' },
  grass: { walkable: true, color: '#2b2b28', char: ',' },
  rubble: { walkable: false, color: '#4a4a42', char: '%' },
  water: { walkable: false, color: '#3a5a7a', char: '~' },
  hazard: { walkable: false, color: '#b4552d', char: 'X' },
};

export function isTileWalkable(tile: Tile): boolean {
  return TILE_INFO[tile].walkable;
}

export function getTileColor(tile: Tile): string {
  return TILE_INFO[tile].color;
}

// Add subtle dither noise to a color (for procedural rendering)
export function ditherColor(baseColor: string, x: number, y: number): string {
  const noise = ((x * 13 + y * 7) % 3) - 1; // -1, 0, or 1
  const rgb = parseInt(baseColor.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((rgb >> 16) & 0xff) + noise * 2));
  const g = Math.max(0, Math.min(255, ((rgb >> 8) & 0xff) + noise * 2));
  const b = Math.max(0, Math.min(255, (rgb & 0xff) + noise * 2));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}
