import { Biome, Resource } from '../game/types';

export interface ZoneDef {
  name: string;
  biome: Biome;
  description: string;
  hazardDensity: number; // 0-1
  lootTable: LootEntry[];
  npcSpawnTable: NpcSpawnEntry[];
}

export interface LootEntry {
  resource: Resource | "tool" | "weapon";
  weight: number;
  minAmount: number;
  maxAmount: number;
}

export interface NpcSpawnEntry {
  archetype: string;
  weight: number;
}

// 5 biome definitions
export const ZONE_DEFS: Record<Biome, ZoneDef> = {
  mall: {
    name: "Flooded Mall",
    biome: "mall",
    description: "Collapsed shopping center, ankle-deep water",
    hazardDensity: 0.3,
    lootTable: [
      { resource: "food", weight: 5, minAmount: 2, maxAmount: 8 },
      { resource: "water", weight: 3, minAmount: 1, maxAmount: 4 },
      { resource: "meds", weight: 2, minAmount: 1, maxAmount: 3 },
      { resource: "scrap", weight: 4, minAmount: 3, maxAmount: 10 },
      { resource: "parts", weight: 1, minAmount: 1, maxAmount: 2 },
    ],
    npcSpawnTable: [
      { archetype: "trader", weight: 3 },
      { archetype: "wanderer", weight: 2 },
    ],
  },
  
  motor: {
    name: "Motor Pool",
    biome: "motor",
    description: "Burned-out vehicle depot",
    hazardDensity: 0.4,
    lootTable: [
      { resource: "fuel", weight: 5, minAmount: 3, maxAmount: 10 },
      { resource: "parts", weight: 4, minAmount: 2, maxAmount: 6 },
      { resource: "scrap", weight: 5, minAmount: 5, maxAmount: 15 },
      { resource: "ammo", weight: 2, minAmount: 2, maxAmount: 8 },
      { resource: "tool", weight: 2, minAmount: 1, maxAmount: 1 },
    ],
    npcSpawnTable: [
      { archetype: "mechanic", weight: 3 },
      { archetype: "raider", weight: 2 },
    ],
  },
  
  grain: {
    name: "Grain Elevator",
    biome: "grain",
    description: "Tilting concrete silos, rat-infested",
    hazardDensity: 0.2,
    lootTable: [
      { resource: "food", weight: 6, minAmount: 5, maxAmount: 15 },
      { resource: "water", weight: 2, minAmount: 1, maxAmount: 3 },
      { resource: "scrap", weight: 3, minAmount: 2, maxAmount: 8 },
      { resource: "fuel", weight: 2, minAmount: 1, maxAmount: 4 },
    ],
    npcSpawnTable: [
      { archetype: "quartermaster", weight: 2 },
      { archetype: "wanderer", weight: 3 },
    ],
  },
  
  clinic: {
    name: "Clinic Ruins",
    biome: "clinic",
    description: "Half-collapsed medical facility",
    hazardDensity: 0.5,
    lootTable: [
      { resource: "meds", weight: 6, minAmount: 3, maxAmount: 10 },
      { resource: "water", weight: 3, minAmount: 2, maxAmount: 6 },
      { resource: "scrap", weight: 3, minAmount: 2, maxAmount: 6 },
      { resource: "parts", weight: 2, minAmount: 1, maxAmount: 3 },
    ],
    npcSpawnTable: [
      { archetype: "medic", weight: 4 },
      { archetype: "trader", weight: 1 },
    ],
  },
  
  rail: {
    name: "Rail Yard",
    biome: "rail",
    description: "Derailed freight cars and twisted tracks",
    hazardDensity: 0.6,
    lootTable: [
      { resource: "ammo", weight: 4, minAmount: 5, maxAmount: 15 },
      { resource: "fuel", weight: 4, minAmount: 4, maxAmount: 12 },
      { resource: "parts", weight: 5, minAmount: 3, maxAmount: 8 },
      { resource: "scrap", weight: 6, minAmount: 8, maxAmount: 20 },
      { resource: "weapon", weight: 2, minAmount: 1, maxAmount: 1 },
    ],
    npcSpawnTable: [
      { archetype: "scout", weight: 2 },
      { archetype: "raider", weight: 3 },
      { archetype: "oldtimer", weight: 1 },
    ],
  },
};

// Weighted random selection helper
export function weightedRandom<T extends { weight: number }>(
  items: T[],
  rng: { next(): number }
): T | null {
  if (items.length === 0) return null;
  
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let random = rng.next() * totalWeight;
  
  for (const item of items) {
    random -= item.weight;
    if (random <= 0) {
      return item;
    }
  }
  
  return items[items.length - 1];
}
