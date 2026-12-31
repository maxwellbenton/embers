import { ARCHETYPE_DEFS } from '../data/archetypes';
import { generateName } from '../data/names';
import { generateTraits } from '../data/traits';
import { describeZone } from '../world/zones';
import { pick, type Rng } from './rng';
import type { Archetype, NpcCard, Zone } from './types';

let nextId = 0;

export function createNpc(
  archetype: Archetype,
  location: NpcCard['location'],
  zones: Zone[],
  rng: Rng = Math.random,
): NpcCard {
  const def = ARCHETYPE_DEFS[archetype];
  const known = zones.filter((z) => !z.discovered);
  return {
    id: `npc-${Date.now().toString(36)}-${nextId++}`,
    name: generateName(rng),
    archetype,
    traits: generateTraits(rng),
    want: pick(rng, def.commonWants),
    secret: pick(rng, def.commonSecrets),
    disposition: location === 'camp' ? 1 : archetype === 'raider' ? -1 : 0,
    facts: [],
    hints: known.length ? [pick(rng, known)].map((zone) => ({ text: describeZone(zone), zoneId: zone.id })) : [],
    revealedHints: 0,
    quest: null,
    inStandoff: location === 'field' && archetype === 'raider',
    location,
  };
}

export const isTrader = (npc: NpcCard) => npc.archetype === 'trader' || npc.archetype === 'quartermaster';

export const clampDisposition = (value: number) => Math.max(-5, Math.min(5, value));

/** Keeps the six newest facts, without repeats. */
export function rememberFacts(existing: string[], fresh: string[]): string[] {
  const all = [...existing];
  for (const fact of fresh) {
    if (!all.some((f) => f.toLowerCase() === fact.toLowerCase())) all.push(fact);
  }
  return all.slice(-6);
}
