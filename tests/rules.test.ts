import { describe, expect, it } from 'vitest';
import { price, TRADEABLE } from '../src/game/barter';
import { findSpot, STRUCTURE_DEFS } from '../src/game/build';
import { endDay, type DayState } from '../src/game/day';
import { allowedIntents, resolveTurn } from '../src/game/intents';
import { createNpc, rememberFacts } from '../src/game/npcs';
import { MAX_WEIGHT, packWeight, roomFor } from '../src/game/pack';
import { seeded } from '../src/game/rng';
import type { NpcCard, NpcIntent, NpcTurn, StructureType } from '../src/game/types';
import { campMap } from '../src/world/mapgen';
import { START_ZONES } from '../src/world/zones';

const npc = (over: Partial<NpcCard> = {}): NpcCard => ({
  ...createNpc('wanderer', 'field', START_ZONES, seeded(1)),
  ...over,
});
const turn = (intent: NpcIntent, dispositionDelta: NpcTurn['dispositionDelta'] = 0): NpcTurn => ({
  say: 'Hm.', mood: 'neutral', intent, dispositionDelta,
});
const ctx = { shift: 0, hasRoom: true };

describe('what a conversation is allowed to do', () => {
  const cases: [string, Partial<NpcCard>, NpcIntent, boolean, Partial<typeof ctx>?][] = [
    ['a trader trades', { archetype: 'trader' }, 'offer_trade', true],
    ['a wanderer has no goods', {}, 'offer_trade', false],
    ['nobody trades at gunpoint', { archetype: 'trader', inStandoff: true }, 'offer_trade', false],
    ['a neutral stranger shares a hint', { disposition: 0 }, 'reveal_hint', true],
    ['a wary one does not', { disposition: -1 }, 'reveal_hint', false],
    ['nobody has a second hint', { revealedHints: 1 }, 'reveal_hint', false],
    ['a friend joins', { disposition: 2 }, 'agree_recruit', true],
    ['a stranger does not', { disposition: 1 }, 'agree_recruit', false],
    ['nobody joins a full camp', { disposition: 5 }, 'agree_recruit', false, { hasRoom: false }],
    ['someone at camp has already joined', { disposition: 5, location: 'camp' }, 'agree_recruit', false],
    ['a trusting campmate asks a favour', { disposition: 2, location: 'camp' }, 'start_quest', true],
    ['they only ask once', { disposition: 5, location: 'camp', quest: { resource: 'food', amount: 1, done: true } }, 'start_quest', false],
    ['a calm raider lowers the gun', { inStandoff: true, disposition: 0 }, 'deescalate', true],
    ['a wary raider keeps it up', { inStandoff: true, disposition: -1 }, 'deescalate', false],
    ['a raider in a standoff can attack', { inStandoff: true }, 'turn_hostile', true],
    ['a calm stranger cannot', { disposition: 0 }, 'turn_hostile', false],
    ['nobody at camp ever attacks', { disposition: -5, location: 'camp' }, 'turn_hostile', false],
  ];
  it.each(cases)('%s', (_, card, intent, allowed, extra) => {
    const context = { ...ctx, ...extra };
    expect(resolveTurn(npc(card), turn(intent), context).intent).toBe(allowed ? intent : 'none');
    expect(allowedIntents(npc(card), context).includes(intent)).toBe(allowed);
  });

  it('moves an opinion by at most 2 in one conversation', () => {
    expect(resolveTurn(npc(), turn('none', 1), { ...ctx, shift: 1 }).delta).toBe(1);
    expect(resolveTurn(npc(), turn('none', 1), { ...ctx, shift: 2 }).delta).toBe(0);
    expect(resolveTurn(npc(), turn('none', -1), { ...ctx, shift: -2 }).delta).toBe(0);
  });

  it('counts the change made in the same breath', () => {
    expect(resolveTurn(npc({ disposition: 1 }), turn('agree_recruit', 1), ctx).intent).toBe('agree_recruit');
  });
});

describe('trade', () => {
  it('never lets you sell for more than you paid', () => {
    for (let disposition = -5; disposition <= 5; disposition++) {
      for (const archetype of ['trader', 'quartermaster'] as const) {
        for (const resource of TRADEABLE) {
          for (const amount of [1, 3, 5, 10]) {
            const card = npc({ archetype, disposition, location: 'camp' });
            expect(price(card, resource, amount, 'sell')).toBeLessThan(price(card, resource, amount, 'buy'));
          }
        }
      }
    }
  });
  it('gets cheaper as people warm to you', () => {
    expect(price(npc({ disposition: 5 }), 'meds', 10, 'buy')).toBeLessThan(price(npc({ disposition: -5 }), 'meds', 10, 'buy'));
  });
});

describe('the pack', () => {
  it('takes only what fits', () => {
    expect(roomFor({}, 'food', 10)).toBe(10);
    expect(roomFor({ food: MAX_WEIGHT - 2 }, 'food', 10)).toBe(2);
    expect(roomFor({ food: MAX_WEIGHT }, 'food', 1)).toBe(0);
    expect(packWeight({ meds: 4, parts: 2 })).toBe(5);
  });
});

describe('memory', () => {
  it('keeps the six newest facts without repeats', () => {
    const facts = rememberFacts(['a', 'b', 'c', 'd', 'e'], ['B', 'f', 'g']);
    expect(facts).toEqual(['b', 'c', 'd', 'e', 'f', 'g']);
  });
});

describe('building', () => {
  it('finds a free spot for everything, off the fire', () => {
    const map = campMap();
    const structures = [];
    for (const type of Object.keys(STRUCTURE_DEFS) as StructureType[]) {
      const spot = findSpot(map, structures, type, { x: 12, y: 8 });
      expect(spot).not.toBeNull();
      structures.push({ id: type, type, ...spot! });
    }
    expect(new Set(structures.map((s) => `${s.x},${s.y}`)).size).toBe(structures.length);
  });
});

describe('the end of a day', () => {
  const quiet = () => 0.39; // no event, no raid
  const state = (over: Partial<DayState> = {}): DayState => ({
    camp: { day: 1, morale: 50, hungryDays: 0, radioDays: 0, structures: [] },
    resources: { food: 10, water: 10, meds: 0, scrap: 0, parts: 0, fuel: 0, ammo: 0 },
    npcs: [1, 2, 3].map((n) => npc({ id: `n${n}`, location: 'camp', archetype: 'medic', disposition: n })),
    zones: START_ZONES,
    hp: 50,
    ...over,
  });

  it('feeds everyone and heals you', () => {
    const next = endDay(state(), quiet);
    expect(next.resources).toMatchObject({ food: 7, water: 7 });
    expect(next.hp).toBe(85);
    expect(next.camp.day).toBe(2);
    expect(next.result).toBe('playing');
  });

  it('gives a day of grace before anyone starves', () => {
    const hungry = state({ resources: { ...state().resources, food: 0 } });
    const first = endDay(hungry, quiet);
    expect(first.npcs).toHaveLength(3);
    const second = endDay(first, quiet);
    expect(second.npcs.map((n) => n.id)).toEqual(['n2', 'n3']);
    expect(second.report.losses).toHaveLength(1);
  });

  it('is lost when nobody is left', () => {
    const last = state({ npcs: state().npcs.slice(0, 1), resources: { ...state().resources, food: 0, water: 0 } });
    expect(endDay(endDay(last, quiet), quiet).result).toBe('lost');
  });

  it('is won after seven days on air', () => {
    const camp = { ...state().camp, radioDays: 6, structures: [{ id: 'r', type: 'radio' as const, x: 1, y: 1 }] };
    expect(endDay(state({ camp }), quiet).result).toBe('won');
  });
});
