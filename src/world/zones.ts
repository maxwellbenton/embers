import type { Archetype, Biome, Resource, Tile, Zone } from '../game/types';

interface ZoneDef {
  description: string;
  ground: Tile;
  obstacle: Tile;
  obstacles: number;
  loot: { resource: Resource; weight: number; min: number; max: number }[];
  npcs: { archetype: Archetype; weight: number }[];
}

export const ZONE_DEFS: Record<Biome, ZoneDef> = {
  mall: {
    description: 'A collapsed shopping center, half under water',
    ground: 'floor',
    obstacle: 'water',
    obstacles: 60,
    loot: [
      { resource: 'food', weight: 5, min: 2, max: 6 },
      { resource: 'water', weight: 4, min: 2, max: 5 },
      { resource: 'meds', weight: 1, min: 1, max: 3 },
      { resource: 'scrap', weight: 4, min: 3, max: 8 },
      { resource: 'parts', weight: 1, min: 1, max: 2 },
    ],
    npcs: [
      { archetype: 'trader', weight: 3 },
      { archetype: 'wanderer', weight: 2 },
    ],
  },
  grain: {
    description: 'Tilting concrete silos, overrun by dogs',
    ground: 'grass',
    obstacle: 'rubble',
    obstacles: 50,
    loot: [
      { resource: 'food', weight: 6, min: 4, max: 10 },
      { resource: 'water', weight: 3, min: 2, max: 5 },
      { resource: 'scrap', weight: 3, min: 2, max: 8 },
      { resource: 'fuel', weight: 2, min: 1, max: 4 },
    ],
    npcs: [
      { archetype: 'quartermaster', weight: 1 },
      { archetype: 'oldtimer', weight: 2 },
      { archetype: 'wanderer', weight: 3 },
    ],
  },
  motor: {
    description: 'A burned-out vehicle depot',
    ground: 'grass',
    obstacle: 'rubble',
    obstacles: 80,
    loot: [
      { resource: 'fuel', weight: 5, min: 3, max: 8 },
      { resource: 'parts', weight: 5, min: 2, max: 5 },
      { resource: 'scrap', weight: 5, min: 5, max: 12 },
      { resource: 'ammo', weight: 2, min: 2, max: 8 },
    ],
    npcs: [
      { archetype: 'mechanic', weight: 3 },
      { archetype: 'raider', weight: 3 },
    ],
  },
  clinic: {
    description: 'A half-collapsed hospital wing',
    ground: 'floor',
    obstacle: 'hazard',
    obstacles: 60,
    loot: [
      { resource: 'meds', weight: 6, min: 2, max: 6 },
      { resource: 'water', weight: 4, min: 2, max: 6 },
      { resource: 'food', weight: 2, min: 2, max: 5 },
      { resource: 'parts', weight: 2, min: 1, max: 3 },
    ],
    npcs: [
      { archetype: 'medic', weight: 3 },
      { archetype: 'trader', weight: 1 },
      { archetype: 'raider', weight: 1 },
    ],
  },
  rail: {
    description: 'Derailed freight cars and twisted track',
    ground: 'grass',
    obstacle: 'rubble',
    obstacles: 90,
    loot: [
      { resource: 'ammo', weight: 4, min: 5, max: 12 },
      { resource: 'fuel', weight: 3, min: 3, max: 8 },
      { resource: 'parts', weight: 6, min: 3, max: 7 },
      { resource: 'scrap', weight: 6, min: 6, max: 14 },
    ],
    npcs: [
      { archetype: 'scout', weight: 2 },
      { archetype: 'raider', weight: 3 },
      { archetype: 'oldtimer', weight: 1 },
    ],
  },
};

export const START_ZONES: Zone[] = [
  { id: 'mall', name: 'Flooded Mall', biome: 'mall', distance: 3, discovered: true, seed: 12345 },
  { id: 'grain', name: 'Grain Elevator', biome: 'grain', distance: 6, discovered: false, seed: 34567 },
  { id: 'motor', name: 'Motor Pool', biome: 'motor', distance: 8, discovered: false, seed: 23456 },
  { id: 'clinic', name: 'Clinic Ruins', biome: 'clinic', distance: 10, discovered: false, seed: 45678 },
  { id: 'rail', name: 'Rail Yard', biome: 'rail', distance: 12, discovered: false, seed: 56789 },
];

/** Close zones are walked to, so running out of fuel never ends the game. */
export function fuelCost(zone: Zone, hasMechanic: boolean): number {
  if (zone.distance <= 4) return 0;
  return Math.ceil((zone.distance / 2) * (hasMechanic ? 0.75 : 1));
}

/** A true description of a zone, taken from the tables above. */
export function describeZone(zone: Zone): string {
  const [first, second] = [...ZONE_DEFS[zone.biome].loot].sort((a, b) => b.weight - a.weight);
  const danger = zone.distance >= 10 ? 'Dangerous, though.' : 'Watch for dogs.';
  return `There's a place called the ${zone.name}, ${zone.distance} km out. Mostly ${first.resource} and ${second.resource}. ${danger}`;
}
