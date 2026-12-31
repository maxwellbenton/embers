import type { NpcCard, Resource } from './types';

const VALUE: Record<Exclude<Resource, 'scrap'>, number> = {
  food: 2,
  water: 2,
  meds: 5,
  parts: 4,
  fuel: 3,
  ammo: 1,
};

export type Tradeable = keyof typeof VALUE;
export const TRADEABLE = Object.keys(VALUE) as Tradeable[];

/**
 * Prices are in scrap. Someone who likes you (+5) charges half, someone who hates you (-5)
 * charges half as much again. Selling always pays less than buying, so trade can't print scrap.
 */
export function price(npc: NpcCard, resource: Tradeable, amount: number, mode: 'buy' | 'sell'): number {
  const settled = npc.archetype === 'trader' && npc.location === 'camp' ? 0.8 : 1;
  const buy = Math.max(1, Math.ceil(VALUE[resource] * amount * (1 - npc.disposition / 10) * settled));
  return mode === 'buy' ? buy : Math.floor(Math.min(buy, VALUE[resource] * amount) / 2);
}
