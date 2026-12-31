import type { MapData, NpcCard, Point, Structure, StructureType } from './types';
import { isWalkable } from '../world/tiles';
import { HEARTH } from '../world/mapgen';

export interface StructureDef {
  name: string;
  description: string;
  cost: { parts: number; scrap: number };
  size: [width: number, height: number];
  limit?: number;
}

export const STRUCTURE_DEFS: Record<StructureType, StructureDef> = {
  garden: { name: 'Garden plot', description: '+2 food a day', cost: { parts: 2, scrap: 8 }, size: [1, 1] },
  still: { name: 'Water still', description: '+2 water a day', cost: { parts: 4, scrap: 10 }, size: [1, 1] },
  bunk: { name: 'Bunk', description: 'Room for one more person', cost: { parts: 2, scrap: 10 }, size: [1, 1] },
  barricade: { name: 'Barricade', description: '+5 defense against raids', cost: { parts: 1, scrap: 6 }, size: [1, 1] },
  workshop: { name: 'Workshop', description: '+1 part a day, +2 with a mechanic', cost: { parts: 6, scrap: 20 }, size: [2, 2], limit: 1 },
  infirmary: { name: 'Infirmary', description: 'With a medic, heals you fully overnight', cost: { parts: 6, scrap: 20 }, size: [2, 2], limit: 1 },
  radio: {
    name: 'Radio mast',
    description: 'Finds a new zone each day. Keep it on air for 7 days and help will come. So will raiders.',
    cost: { parts: 14, scrap: 40 },
    size: [1, 2],
    limit: 1,
  },
};

export const count = (structures: Structure[], type: StructureType) =>
  structures.filter((s) => s.type === type).length;

export const has = (npcs: NpcCard[], archetype: NpcCard['archetype']) =>
  npcs.some((n) => n.location === 'camp' && n.archetype === archetype);

export const capacity = (structures: Structure[]) => 4 + count(structures, 'bunk');

export const defense = (structures: Structure[], npcs: NpcCard[]) =>
  count(structures, 'barricade') * 5 + (has(npcs, 'raider') ? 4 : 0);

function fits(map: MapData, structures: Structure[], type: StructureType, x: number, y: number) {
  const [w, h] = STRUCTURE_DEFS[type].size;
  for (let ty = y; ty < y + h; ty++) {
    for (let tx = x; tx < x + w; tx++) {
      if (!isWalkable(map, tx, ty)) return false;
      if (Math.abs(tx + 0.5 - HEARTH.x) < 2 && Math.abs(ty + 0.5 - HEARTH.y) < 2) return false;
    }
  }
  return structures.every((s) => {
    const [sw, sh] = STRUCTURE_DEFS[s.type].size;
    return x >= s.x + sw || x + w <= s.x || y >= s.y + sh || y + h <= s.y;
  });
}

/** The free spot closest to the player, so where you stand is where you build. */
export function findSpot(map: MapData, structures: Structure[], type: StructureType, near: Point): Point | null {
  let best: Point | null = null;
  let bestDistance = Infinity;
  for (let y = 1; y < map.height - 1; y++) {
    for (let x = 1; x < map.width - 1; x++) {
      const distance = Math.hypot(x + 0.5 - near.x, y + 0.5 - near.y);
      if (distance < bestDistance && fits(map, structures, type, x, y)) {
        best = { x, y };
        bestDistance = distance;
      }
    }
  }
  return best;
}
