import type { Entity, MapData, NpcCard, Point, Structure } from '../game/types';
import { campMap, generateZone, HEARTH } from './mapgen';
import { isWalkable } from './tiles';
import type { Zone } from '../game/types';

/** Everything that moves. Kept outside React because it changes every frame. */
export interface World {
  place: 'camp' | 'zone';
  map: MapData;
  player: Point & { facing: number; hurt: number; cooldown: number };
  entities: Entity[];
  shots: { from: Point; to: Point; life: number }[];
  dusk: number; // 100 down to 0
  spawnIn: number;
  time: number;
}

export interface Controls {
  dx: number;
  dy: number;
  attack: boolean;
}

export interface StepResult {
  damage: number;
  ammoUsed: number;
  kills: number;
  duskFell: boolean;
}

export const RUN_SECONDS = 180;
const PLAYER_SPEED = 4;
const REACH = 1.4;
const SHOT_RANGE = 6;
const FOES = {
  dog: { speed: 2.9, damage: 8, sight: 7 },
  raider: { speed: 2.3, damage: 14, sight: 12 },
};

const newPlayer = (at: Point) => ({ ...at, facing: 1, hurt: 0, cooldown: 0 });
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export function campWorld(npcs: NpcCard[]): World {
  const home = npcs.filter((n) => n.location === 'camp');
  return {
    place: 'camp',
    map: campMap(),
    player: newPlayer({ x: HEARTH.x, y: HEARTH.y + 2 }),
    entities: [
      { id: 'hearth', kind: 'hearth', ...HEARTH },
      ...home.map((npc, i): Entity => {
        const angle = (i / home.length) * Math.PI * 2 - Math.PI / 2;
        return {
          id: npc.id,
          kind: 'npc',
          npcId: npc.id,
          x: HEARTH.x + Math.cos(angle) * 3.4,
          y: HEARTH.y + Math.sin(angle) * 2.6,
        };
      }),
    ],
    shots: [],
    dusk: 100,
    spawnIn: 0,
    time: 0,
  };
}

export function zoneWorld(zone: Zone, day: number, createStranger: (a: NpcCard['archetype']) => NpcCard) {
  const { map, start, entities, strangers } = generateZone(zone, day);
  const npcs = strangers.map(({ archetype, at }) => ({ npc: createStranger(archetype), at }));
  const world: World = {
    place: 'zone',
    map,
    player: newPlayer(start),
    entities: [
      ...entities,
      ...npcs.map(({ npc, at }): Entity => ({ id: npc.id, kind: 'npc', npcId: npc.id, ...at })),
    ],
    shots: [],
    dusk: 100,
    spawnIn: 0,
    time: 0,
  };
  return { world, npcs: npcs.map(({ npc }) => npc) };
}

/** Moves along each axis separately so things slide along walls. */
function move(map: MapData, body: Point, dx: number, dy: number, r = 0.28) {
  const clear = (x: number, y: number) =>
    isWalkable(map, x - r, y - r) && isWalkable(map, x + r, y - r) &&
    isWalkable(map, x - r, y + r) && isWalkable(map, x + r, y + r);
  if (clear(body.x + dx, body.y)) body.x += dx;
  if (clear(body.x, body.y + dy)) body.y += dy;
}

export function canSee(map: MapData, a: Point, b: Point): boolean {
  const steps = Math.ceil(distance(a, b) * 4);
  for (let i = 1; i < steps; i++) {
    if (!isWalkable(map, a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps)) return false;
  }
  return true;
}

const isFoe = (e: Entity): e is Entity & { kind: 'dog' | 'raider' } => e.kind === 'dog' || e.kind === 'raider';

/** Advances the world by one fixed step. */
export function step(world: World, controls: Controls, dt: number, ammo: number, rng = Math.random): StepResult {
  const { player, map } = world;
  const result: StepResult = { damage: 0, ammoUsed: 0, kills: 0, duskFell: false };
  world.time += dt;
  player.hurt = Math.max(0, player.hurt - dt);
  player.cooldown = Math.max(0, player.cooldown - dt);
  world.shots = world.shots.filter((s) => (s.life -= dt) > 0);

  const length = Math.hypot(controls.dx, controls.dy);
  if (length) {
    move(map, player, (controls.dx / length) * PLAYER_SPEED * dt, (controls.dy / length) * PLAYER_SPEED * dt);
    if (controls.dx) player.facing = Math.sign(controls.dx);
  }

  if (world.place === 'camp') {
    for (const e of world.entities) if (e.kind === 'npc') amble(world, e, dt, rng);
    return result;
  }

  if (controls.attack && !player.cooldown) {
    const target = world.entities
      .filter((e) => isFoe(e) && distance(e, player) <= SHOT_RANGE && canSee(map, player, e))
      .sort((a, b) => distance(a, player) - distance(b, player))[0];
    const close = target && distance(target, player) <= REACH;
    if (target && (close || ammo > 0)) {
      const melee = close && ammo === 0;
      target.hp = (target.hp ?? 0) - (melee ? 12 : 20);
      player.cooldown = melee ? 0.5 : 0.35;
      player.facing = Math.sign(target.x - player.x) || player.facing;
      if (!melee) {
        result.ammoUsed = 1;
        world.shots.push({ from: { x: player.x, y: player.y }, to: { x: target.x, y: target.y }, life: 0.08 });
      }
      if (target.hp <= 0) {
        world.entities = world.entities.filter((e) => e !== target);
        result.kills = 1;
      }
    }
  }

  for (const e of world.entities) {
    if (!isFoe(e)) continue;
    const foe = FOES[e.kind];
    const gap = distance(e, player);
    e.cooldown = Math.max(0, (e.cooldown ?? 0) - dt);
    const sight = world.dusk > 0 ? foe.sight : 99;
    if (gap > sight || (gap > 3 && world.dusk > 0 && !canSee(map, e, player))) continue;
    if (gap > 0.7) {
      move(map, e, ((player.x - e.x) / gap) * foe.speed * dt, ((player.y - e.y) / gap) * foe.speed * dt);
    } else if (!e.cooldown) {
      e.cooldown = 0.9;
      result.damage += foe.damage;
      player.hurt = 0.2;
    }
  }

  const before = world.dusk;
  world.dusk = Math.max(0, world.dusk - (100 / RUN_SECONDS) * dt);
  result.duskFell = before > 0 && world.dusk === 0;

  // After dark, more dogs keep coming
  if (world.dusk === 0 && (world.spawnIn -= dt) <= 0) {
    world.spawnIn = 5;
    const angle = rng() * Math.PI * 2;
    const at = { x: player.x + Math.cos(angle) * 8, y: player.y + Math.sin(angle) * 8 };
    if (isWalkable(map, at.x, at.y)) {
      world.entities.push({ id: `night-${world.time.toFixed(2)}`, kind: 'dog', hp: 30, ...at });
    }
  }
  return result;
}

function amble(world: World, e: Entity, dt: number, rng: () => number) {
  if (distance(e, world.player) < 1.8) return; // stops to talk
  e.wait = (e.wait ?? 1 + rng() * 5) - dt;
  if (e.wait > 0) return;
  if (!e.target) {
    const angle = rng() * Math.PI * 2;
    const r = 2 + rng() * 4;
    e.target = { x: HEARTH.x + Math.cos(angle) * r * 1.4, y: HEARTH.y + Math.sin(angle) * r };
  }
  const gap = distance(e, e.target);
  if (gap < 0.2 || e.wait < -6) {
    e.target = undefined;
    e.wait = 3 + rng() * 6;
    return;
  }
  move(world.map, e, ((e.target.x - e.x) / gap) * 0.9 * dt, ((e.target.y - e.y) / gap) * 0.9 * dt);
}

/** What pressing E would act on. */
export function nearest(world: World): Entity | null {
  const near = world.entities
    .filter((e) => (e.kind === 'npc' || e.kind === 'loot' || e.kind === 'exit' || e.kind === 'hearth') && distance(e, world.player) <= REACH)
    .sort((a, b) => distance(a, world.player) - distance(b, world.player));
  return near[0] ?? null;
}

export const structureCentre = (s: Structure, size: [number, number]): Point => ({
  x: s.x + size[0] / 2,
  y: s.y + size[1] / 2,
});
