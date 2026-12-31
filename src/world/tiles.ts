import type { MapData, Tile } from '../game/types';

export const TILE_SIZE = 48; // a 16px tile drawn at 3x

const TILES: Record<Tile, { walkable: boolean; color: string }> = {
  floor: { walkable: true, color: '#3a3a35' },
  wall: { walkable: false, color: '#1b1b15' },
  door: { walkable: true, color: '#54483a' },
  grass: { walkable: true, color: '#30332a' },
  rubble: { walkable: false, color: '#57564c' },
  water: { walkable: false, color: '#2f4a5e' },
  hazard: { walkable: false, color: '#7a3d22' },
};

export const tileColor = (tile: Tile) => TILES[tile].color;

export function tileAt(map: MapData, x: number, y: number): Tile {
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return 'wall';
  return map.tiles[ty * map.width + tx];
}

export const isWalkable = (map: MapData, x: number, y: number) => TILES[tileAt(map, x, y)].walkable;
