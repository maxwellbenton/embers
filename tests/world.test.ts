import { describe, expect, it } from 'vitest';
import { createNpc } from '../src/game/npcs';
import { seeded } from '../src/game/rng';
import { generateZone, reachable } from '../src/world/mapgen';
import { canSee, nearest, step, zoneWorld, type World } from '../src/world/world';
import { fuelCost, START_ZONES } from '../src/world/zones';

const still = { dx: 0, dy: 0, attack: false };
const run = (zone = START_ZONES[0]) => zoneWorld(zone, 1, (a) => createNpc(a, 'field', START_ZONES, seeded(3))).world;
const only = (world: World, ...entities: World['entities']) => ({ ...world, entities });

describe('zones', () => {
  it('come out the same for the same day, and different the next', () => {
    expect(generateZone(START_ZONES[2], 4)).toEqual(generateZone(START_ZONES[2], 4));
    expect(generateZone(START_ZONES[2], 4)).not.toEqual(generateZone(START_ZONES[2], 5));
  });

  it('never put anything out of reach', () => {
    for (const zone of START_ZONES) {
      for (let day = 1; day <= 40; day++) {
        const { map, start, entities, strangers } = generateZone(zone, day);
        const open = new Set(reachable(map, start).map((p) => `${p.x},${p.y}`));
        for (const { x, y } of [...entities.filter((e) => e.kind !== 'exit'), ...strangers.map((s) => s.at)]) {
          expect(open.has(`${x},${y}`)).toBe(true);
        }
        expect(open.size).toBeGreaterThan(600);
      }
    }
  });

  it('can always reach at least one for free', () => {
    expect(START_ZONES.some((z) => z.discovered && fuelCost(z, false) === 0)).toBe(true);
  });
});

describe('out in the field', () => {
  it('stops at walls', () => {
    const world = only(run());
    for (let i = 0; i < 600; i++) step(world, { ...still, dy: 1 }, 1 / 60, 0);
    expect(world.player.y).toBeLessThan(world.map.height - 1);
  });

  it('chases, bites and can be fought off', () => {
    const base = run();
    const world = only(base, { id: 'd', kind: 'dog', hp: 30, x: base.player.x + 2, y: base.player.y });
    let damage = 0;
    for (let i = 0; i < 120; i++) damage += step(world, still, 1 / 60, 0).damage;
    expect(damage).toBeGreaterThan(0);
    let ammo = 0;
    let kills = 0;
    for (let i = 0; i < 120; i++) {
      const result = step(world, { ...still, attack: true }, 1 / 60, 10);
      ammo += result.ammoUsed;
      kills += result.kills;
    }
    expect({ ammo, kills }).toEqual({ ammo: 2, kills: 1 });
  });

  it('gets dark after three minutes, and then more dogs come', () => {
    const world = only(run());
    let fell = 0;
    for (let i = 0; i < 181 * 60; i++) if (step(world, still, 1 / 60, 0, seeded(i)).duskFell) fell++;
    expect(fell).toBe(1);
    for (let i = 0; i < 60 * 60; i++) step(world, still, 1 / 60, 0, seeded(i));
    expect(world.entities.length).toBeGreaterThan(0);
  });

  it('starts next to the way home', () => {
    expect(nearest(run())?.kind).toBe('exit');
  });

  it('cannot see through walls', () => {
    const { map, player } = run();
    expect(canSee(map, player, { x: player.x, y: player.y - 1 })).toBe(true);
    expect(canSee(map, player, { x: player.x, y: map.height + 2 })).toBe(false);
  });
});
