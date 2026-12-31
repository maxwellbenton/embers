import { int, pickWeighted, seeded } from '../game/rng';
import type { Archetype, Entity, MapData, Point, Tile, Zone } from '../game/types';
import { isWalkable } from './tiles';
import { ZONE_DEFS } from './zones';

const CAMP = [
  '########################',
  '#......................#',
  '#......................#',
  '#......................#',
  '#...##............##...#',
  '#...##............##...#',
  '#......................#',
  '#......................#',
  '#......................#',
  '#......................#',
  '#...##............##...#',
  '#...##............##...#',
  '#......................#',
  '#......................#',
  '#......................#',
  '########################',
];

export const HEARTH: Point = { x: 12, y: 8 };

export function campMap(): MapData {
  return {
    width: CAMP[0].length,
    height: CAMP.length,
    tiles: CAMP.flatMap((row) => [...row].map((c): Tile => (c === '#' ? 'wall' : 'floor'))),
  };
}

export interface GeneratedZone {
  map: MapData;
  start: Point;
  entities: Entity[];
  strangers: { archetype: Archetype; at: Point }[];
}

const SIZE = 40;

/** Builds a zone. The same zone on the same day always comes out the same. */
export function generateZone(zone: Zone, day: number): GeneratedZone {
  const rng = seeded(zone.seed + day * 7919);
  const def = ZONE_DEFS[zone.biome];
  const tiles: Tile[] = new Array(SIZE * SIZE).fill(def.ground);
  const map: MapData = { width: SIZE, height: SIZE, tiles };
  const set = (x: number, y: number, tile: Tile) => (tiles[y * SIZE + x] = tile);

  for (let i = 0; i < SIZE; i++) {
    set(i, 0, 'wall');
    set(i, SIZE - 1, 'wall');
    set(0, i, 'wall');
    set(SIZE - 1, i, 'wall');
  }

  for (let i = 0; i < def.obstacles; i++) {
    set(int(rng, 1, SIZE - 2), int(rng, 1, SIZE - 2), def.obstacle);
  }

  for (let i = int(rng, 7, 10); i > 0; i--) {
    const w = int(rng, 5, 9);
    const h = int(rng, 5, 8);
    const left = int(rng, 2, SIZE - w - 3);
    const top = int(rng, 2, SIZE - h - 7); // leaves the south edge open for the way in
    for (let y = top; y < top + h; y++) {
      for (let x = left; x < left + w; x++) {
        const edge = x === left || y === top || x === left + w - 1 || y === top + h - 1;
        set(x, y, edge ? 'wall' : 'floor');
      }
    }
    // Two doors, so a room is never a dead end
    set(left + int(rng, 1, w - 2), rng() < 0.5 ? top : top + h - 1, 'door');
    set(rng() < 0.5 ? left : left + w - 1, top + int(rng, 1, h - 2), 'door');
  }

  const start = { x: SIZE / 2 + 0.5, y: SIZE - 2.5 };
  for (let y = SIZE - 4; y < SIZE - 1; y++) {
    for (let x = SIZE / 2 - 2; x <= SIZE / 2 + 2; x++) set(x, y, def.ground);
  }

  // Only place things the player can walk to
  const open = reachable(map, start).filter((p) => Math.hypot(p.x - start.x, p.y - start.y) > 6);
  const place = (): Point => open.splice(int(rng, 0, open.length - 1), 1)[0];

  const entities: Entity[] = [{ id: 'exit', kind: 'exit', ...start }];
  for (let i = int(rng, 12, 16); i > 0; i--) {
    const { resource, min, max } = pickWeighted(rng, def.loot);
    entities.push({ id: `loot-${i}`, kind: 'loot', ...place(), loot: { resource, amount: int(rng, min, max) } });
  }
  for (let i = 2 + Math.floor(zone.distance / 3) + int(rng, 0, 1); i > 0; i--) {
    entities.push({ id: `dog-${i}`, kind: 'dog', ...place(), hp: 30 });
  }

  const strangers = Array.from({ length: int(rng, 1, 2) }, () => ({
    archetype: pickWeighted(rng, def.npcs).archetype,
    at: place(),
  }));

  return { map, start, entities, strangers };
}

/** Centres of every tile that can be walked to from a point. */
export function reachable(map: MapData, from: Point): Point[] {
  const queue = [{ x: Math.floor(from.x), y: Math.floor(from.y) }];
  const seen = new Set([queue[0].y * map.width + queue[0].x]);
  for (const { x, y } of queue) {
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const key = ny * map.width + nx;
      if (seen.has(key) || !isWalkable(map, nx, ny)) continue;
      seen.add(key);
      queue.push({ x: nx, y: ny });
    }
  }
  return queue.map(({ x, y }) => ({ x: x + 0.5, y: y + 0.5 }));
}
