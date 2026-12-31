import { RESOURCES, type Pack, type Resource, type Resources } from './types';

export const MAX_WEIGHT = 40;

export const WEIGHTS: Resources = {
  food: 1,
  water: 1,
  meds: 0.5,
  scrap: 1,
  parts: 1.5,
  fuel: 1.5,
  ammo: 0.1,
};

export const packWeight = (pack: Pack) =>
  RESOURCES.reduce((sum, r) => sum + (pack[r] ?? 0) * WEIGHTS[r], 0);

/** How much of a find still fits. */
export function roomFor(pack: Pack, resource: Resource, amount: number): number {
  const free = MAX_WEIGHT - packWeight(pack);
  return Math.max(0, Math.min(amount, Math.floor(free / WEIGHTS[resource] + 1e-9)));
}

/** Adds amounts (which may be negative) without letting anything go below zero. */
export function addTo(resources: Resources, change: Pack): Resources {
  const next = { ...resources };
  for (const r of RESOURCES) next[r] = Math.max(0, next[r] + (change[r] ?? 0));
  return next;
}
