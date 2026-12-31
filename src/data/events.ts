import { pick, type Rng } from '../game/rng';
import type { Pack } from '../game/types';

export interface EveningEvent {
  text: string;
  resources?: Pack;
  morale: number;
}

export const EVENING_EVENTS: EveningEvent[] = [
  { text: 'Someone found a stash of supplies while clearing rubble.', resources: { scrap: 5, parts: 2 }, morale: 2 },
  { text: 'A tool everyone relied on broke during repairs.', morale: -3 },
  { text: "Everyone got a good night's sleep for once.", morale: 4 },
  { text: 'An argument broke out over rations.', morale: -5 },
  { text: 'A brief rain shower filled some containers.', resources: { water: 3 }, morale: 1 },
  { text: 'Rats got into the food stores.', resources: { food: -2 }, morale: -2 },
  { text: 'Stories around the fire lifted the mood.', morale: 5 },
  { text: 'Someone got sick and needed medicine.', resources: { meds: -1 }, morale: -3 },
  { text: "Something that's been broken for weeks works again.", morale: 3 },
  { text: 'A box of ammunition turned up in an old locker.', resources: { ammo: 8 }, morale: 2 },
];

/** Four evenings in ten are quiet. */
export const rollEvent = (rng: Rng): EveningEvent | null =>
  rng() < 0.4 ? null : pick(rng, EVENING_EVENTS);
