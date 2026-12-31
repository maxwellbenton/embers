import { rollEvent } from '../data/events';
import { count, defense, has } from './build';
import { addTo } from './pack';
import { int, pick, type Rng } from './rng';
import type { Camp, NpcCard, Pack, Resources, Zone } from './types';

export const DAYS_ON_AIR_TO_WIN = 7;
const FIRST_RAID_DAY = 5;

export interface DayState {
  camp: Camp;
  resources: Resources;
  npcs: NpcCard[];
  zones: Zone[];
  hp: number;
}

export interface DayReport {
  day: number;
  used: Pack;
  made: Pack;
  morale: number;
  events: string[];
  losses: string[];
}

export interface DayOutcome extends DayState {
  report: DayReport;
  result: 'playing' | 'lost' | 'won';
}

export function endDay(state: DayState, rng: Rng = Math.random): DayOutcome {
  const { camp } = state;
  const { structures } = camp;
  let npcs = state.npcs.filter((n) => n.location === 'camp');
  let zones = state.zones;
  const people = npcs.length;
  const events: string[] = [];
  const losses: string[] = [];
  let morale = -2;

  // Food and water
  const need = { food: Math.max(1, people - (has(npcs, 'quartermaster') ? 1 : 0)), water: people };
  const used = {
    food: Math.min(need.food, state.resources.food),
    water: Math.min(need.water, state.resources.water),
  };
  const hungry = used.food < need.food;
  const thirsty = used.water < need.water;
  if (hungry) morale -= 8;
  if (thirsty) morale -= 10;
  const hungryDays = hungry || thirsty ? camp.hungryDays + 1 : 0;

  // What the camp makes
  const made: Pack = {
    food: count(structures, 'garden') * 2,
    water: count(structures, 'still') * 2,
    parts: count(structures, 'workshop') * (has(npcs, 'mechanic') ? 2 : 1),
    scrap: npcs.filter((n) => n.archetype === 'wanderer').length,
  };
  let resources = addTo(addTo(state.resources, { food: -used.food, water: -used.water }), made);

  if (resources.food >= people * 3 && resources.water >= people * 3) morale += 4;
  if (has(npcs, 'oldtimer')) morale += 1;
  if (count(structures, 'radio')) morale += 1;

  // Something happens most evenings
  const event = rollEvent(rng);
  if (event) {
    events.push(event.text);
    morale += event.morale;
    if (event.resources) resources = addTo(resources, event.resources);
  }

  const onAir = count(structures, 'radio') > 0;
  const lose = (how: string) => {
    // The person who likes you least goes first
    const gone = [...npcs].sort((a, b) => a.disposition - b.disposition)[0];
    if (!gone) return;
    npcs = npcs.filter((n) => n !== gone);
    losses.push(`${gone.name} ${how}`);
  };

  // Raids, more often once the mast is broadcasting
  if (camp.day >= FIRST_RAID_DAY && rng() < (onAir ? 0.35 : 0.15)) {
    const strength = 4 + Math.floor(camp.day / 2) + int(rng, 0, 4);
    const guard = defense(structures, npcs);
    const shots = Math.min(resources.ammo, Math.max(0, strength - guard) * 2);
    resources = addTo(resources, { ammo: -shots });
    if (guard + shots / 2 >= strength) {
      events.push(shots ? `Raiders came in the night. The camp held, using ${shots} ammo.` : 'Raiders came in the night. The barricades held.');
      morale += 4;
    } else {
      const taken = { food: -Math.ceil(resources.food / 3), scrap: -Math.ceil(resources.scrap / 3) };
      resources = addTo(resources, taken);
      events.push('Raiders broke through and took a third of the food and scrap.');
      morale -= 10;
      if (rng() < 0.4) lose('was killed in the raid.');
    }
  }

  const nextMorale = Math.max(0, Math.min(100, camp.morale + morale));
  if (hungryDays >= 2) lose(thirsty ? 'died of thirst.' : 'starved.');
  else if (nextMorale < 15) lose('gave up and left in the night.');

  // The mast finds a zone a day, and now and then a stranger hears it
  if (onAir) {
    const hidden = zones.filter((z) => !z.discovered);
    if (hidden.length) {
      const found = pick(rng, hidden);
      zones = zones.map((z) => (z === found ? { ...z, discovered: true } : z));
      events.push(`A voice on the radio mentioned the ${found.name}.`);
    }
  }

  const radioDays = onAir ? camp.radioDays + 1 : 0;
  const healed = count(structures, 'infirmary') && has(npcs, 'medic') ? 100 : 35;

  return {
    camp: { ...camp, day: camp.day + 1, morale: nextMorale, hungryDays, radioDays },
    resources,
    npcs,
    zones,
    hp: Math.min(100, state.hp + healed),
    report: { day: camp.day, used, made, morale: nextMorale - camp.morale, events, losses },
    result: npcs.length === 0 ? 'lost' : radioDays >= DAYS_ON_AIR_TO_WIN ? 'won' : 'playing',
  };
}
