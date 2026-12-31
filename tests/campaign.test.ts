import { describe, expect, it } from 'vitest';
import { capacity, count, findSpot, has, STRUCTURE_DEFS } from '../src/game/build';
import { endDay, type DayState } from '../src/game/day';
import { createNpc } from '../src/game/npcs';
import { addTo, roomFor } from '../src/game/pack';
import { seeded, type Rng } from '../src/game/rng';
import type { Pack, StructureType } from '../src/game/types';
import { campMap, generateZone } from '../src/world/mapgen';
import { fuelCost, START_ZONES } from '../src/world/zones';

/** Plays a whole campaign without the walking: finds a share of each zone's loot and builds sensibly. */
function play(seed: number, share: number, wantsRadio = true) {
  const rng: Rng = seeded(seed);
  const map = campMap();
  let s: DayState = {
    camp: { day: 1, morale: 55, hungryDays: 0, radioDays: 0, structures: [] },
    resources: { food: 10, water: 10, meds: 3, scrap: 15, parts: 3, fuel: 8, ammo: 20 },
    npcs: (['medic', 'mechanic', 'quartermaster'] as const).map((a) => createNpc(a, 'camp', START_ZONES, rng)),
    zones: START_ZONES,
    hp: 100,
  };
  for (let day = 1; day <= 60; day++) {
    // Someone at camp knows a place, and tells you on the first few evenings
    if (day <= 3) {
      const id = s.npcs[day - 1]?.hints[0]?.zoneId;
      s.zones = s.zones.map((z) => (z.id === id ? { ...z, discovered: true } : z));
    }
    const short = s.resources.food < s.npcs.length * 3 || s.resources.water < s.npcs.length * 3;
    const options = s.zones.filter((z) => z.discovered && fuelCost(z, has(s.npcs, 'mechanic')) <= s.resources.fuel);
    const zone = (short && options.find((z) => ['mall', 'grain'].includes(z.biome))) || options[Math.floor(rng() * options.length)];
    const pack: Pack = {};
    for (const e of generateZone(zone, day).entities) {
      if (!e.loot || rng() > share) continue;
      const taken = roomFor(pack, e.loot.resource, e.loot.amount);
      pack[e.loot.resource] = (pack[e.loot.resource] ?? 0) + taken;
    }
    s.resources = addTo(addTo(s.resources, { fuel: -fuelCost(zone, has(s.npcs, 'mechanic')), ammo: -3 }), pack);

    const plan: StructureType[] = ['garden', 'still', ...(wantsRadio ? (['radio'] as const) : []), 'barricade', 'barricade', 'garden', 'still', 'barricade'];
    const have: Partial<Record<StructureType, number>> = {};
    const next = plan.find((t) => (have[t] = (have[t] ?? 0) + 1) > count(s.camp.structures, t));
    if (next) {
      const { cost } = STRUCTURE_DEFS[next];
      if (s.resources.parts >= cost.parts && s.resources.scrap >= cost.scrap) {
        const spot = findSpot(map, s.camp.structures, next, { x: 12, y: 8 })!;
        s.resources = addTo(s.resources, { parts: -cost.parts, scrap: -cost.scrap });
        s.camp = { ...s.camp, structures: [...s.camp.structures, { id: `${day}`, type: next, ...spot }] };
      }
    }
    expect(s.npcs.length).toBeLessThanOrEqual(capacity(s.camp.structures));
    const done = endDay(s, rng);
    if (done.result !== 'playing') return { result: done.result, day };
    s = done;
  }
  return { result: 'stuck' as const, day: 60 };
}

const many = (share: number, wantsRadio?: boolean) => {
  const games = Array.from({ length: 200 }, (_, i) => play(i + 1, share, wantsRadio));
  const wins = games.filter((g) => g.result === 'won').map((g) => g.day).sort((a, b) => a - b);
  return { rate: wins.length / games.length, median: wins[Math.floor(wins.length / 2)] };
};

describe('a whole campaign', () => {
  const steady = many(0.6);
  const careless = many(0.15);
  if (process.env.BALANCE) console.log({ steady, careless });

  it('can usually be won by someone who scavenges well', () => {
    expect(steady.rate).toBeGreaterThan(0.75);
    expect(steady.median).toBeGreaterThanOrEqual(12);
    expect(steady.median).toBeLessThanOrEqual(28);
  });

  it('punishes coming home empty handed', () => {
    expect(careless.rate).toBeLessThan(steady.rate - 0.2);
  });
});
